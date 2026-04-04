import type {
  Message,
  NodeStatus,
  SimNode,
  SimulationState,
} from "@/features/simulation/simulationTypes";
import { cloneState } from "@/sim/core";
import { canDeliverMessage, getLatency } from "@/sim/network";
import {
  getLeaderId,
  majorityCount,
  nextElectionDeadline,
  nextHeartbeatDue,
} from "@/sim/node";
import {
  dequeueDeliverableMessages,
  enqueueEvent,
  enqueueMessage,
} from "@/sim/scheduler";

export function tick(state: SimulationState) {
  const nextState = cloneState(state);
  nextState.time += 1;

  const { delivered, remaining } = dequeueDeliverableMessages(nextState);
  nextState.messages = remaining;

  for (const message of delivered) {
    if (!canDeliverMessage(nextState, message)) {
      enqueueEvent(
        nextState,
        "network",
        `Dropped ${message.type} ${message.from} -> ${message.to}.`,
      );
      continue;
    }

    handleMessage(nextState, message);
  }

  for (const node of Object.values(nextState.nodes)) {
    if (node.status !== "up" || node.role !== "leader") {
      continue;
    }

    if (node.heartbeatDueAt <= nextState.time) {
      broadcastHeartbeat(nextState, node.id);
    }
  }

  for (const node of Object.values(nextState.nodes)) {
    if (node.status !== "up" || node.role === "leader") {
      continue;
    }

    if (node.electionTimeout <= nextState.time) {
      startElection(nextState, node.id);
    }
  }

  return nextState;
}

export function sendClientWrite(state: SimulationState) {
  const nextState = cloneState(state);
  const leaderId = getLeaderId(nextState.nodes);

  if (!leaderId) {
    enqueueEvent(
      nextState,
      "failure",
      "Client write refused because there is no active leader.",
    );
    return nextState;
  }

  const entry = nextState.nextClientValue;
  nextState.nextClientValue += 1;

  enqueueMessage(nextState, {
    type: "clientWrite",
    from: "client",
    to: leaderId,
    deliverAt: nextState.time + 1,
    payload: { entry },
  });
  enqueueEvent(
    nextState,
    "info",
    `Queued client write ${entry} for leader ${leaderId}.`,
  );

  return nextState;
}

export function setNodeStatus(
  state: SimulationState,
  nodeId: string,
  status: NodeStatus,
) {
  const nextState = cloneState(state);
  const node = nextState.nodes[nodeId];

  if (!node || node.status === status) {
    return nextState;
  }

  node.status = status;
  node.role = "follower";
  node.knownLeaderId = undefined;
  node.votedFor = undefined;
  node.votesReceived = [];

  if (status === "down") {
    node.electionTimeout = Number.POSITIVE_INFINITY;
    node.heartbeatDueAt = Number.POSITIVE_INFINITY;
    enqueueEvent(nextState, "failure", `Node ${nodeId} crashed.`);
    return nextState;
  }

  node.electionTimeout = nextElectionDeadline(nextState.time, nodeId, node.term + 1);
  node.heartbeatDueAt = nextHeartbeatDue(nextState.time);
  enqueueEvent(nextState, "info", `Node ${nodeId} restarted and rejoined as follower.`);

  return nextState;
}

export function toggleLinkConnectivity(
  state: SimulationState,
  left: string,
  right: string,
) {
  const nextState = cloneState(state);
  const targets = nextState.links.filter(
    (link) =>
      (link.from === left && link.to === right) ||
      (link.from === right && link.to === left),
  );

  if (targets.length === 0) {
    return nextState;
  }

  const nextConnectivity = !targets[0].connected;

  for (const link of targets) {
    link.connected = nextConnectivity;
  }

  enqueueEvent(
    nextState,
    "network",
    `${left} <-> ${right} ${nextConnectivity ? "reconnected" : "partitioned"}.`,
  );

  return nextState;
}

function handleMessage(state: SimulationState, message: Message) {
  switch (message.type) {
    case "heartbeat":
      handleHeartbeat(state, message);
      return;
    case "append":
      handleAppend(state, message);
      return;
    case "voteRequest":
      handleVoteRequest(state, message);
      return;
    case "voteResponse":
      handleVoteResponse(state, message);
      return;
    case "clientWrite":
      handleClientWrite(state, message);
      return;
    default:
      return;
  }
}

function handleHeartbeat(state: SimulationState, message: Message) {
  const node = state.nodes[message.to];
  const term = message.payload?.term ?? 0;

  if (!node || term < node.term) {
    return;
  }

  if (term > node.term) {
    node.term = term;
    node.votedFor = undefined;
  }

  node.role = "follower";
  node.knownLeaderId = message.payload?.leaderId ?? message.from;
  node.electionTimeout = nextElectionDeadline(state.time, node.id, node.term);
  node.votesReceived = [];

  if (typeof message.payload?.commitIndex === "number") {
    node.commitIndex = Math.max(
      node.commitIndex,
      Math.min(message.payload.commitIndex, node.log.length - 1),
    );
  }
}

function handleAppend(state: SimulationState, message: Message) {
  const node = state.nodes[message.to];
  const entry = message.payload?.entry;
  const term = message.payload?.term ?? 0;

  if (!node || typeof entry !== "number" || term < node.term) {
    return;
  }

  if (term > node.term) {
    node.term = term;
    node.votedFor = undefined;
  }

  node.role = "follower";
  node.knownLeaderId = message.payload?.leaderId ?? message.from;
  node.electionTimeout = nextElectionDeadline(state.time, node.id, node.term);
  node.votesReceived = [];

  if (!node.log.includes(entry)) {
    node.log.push(entry);
  }

  node.commitIndex =
    typeof message.payload?.commitIndex === "number"
      ? Math.min(message.payload.commitIndex, node.log.length - 1)
      : node.log.length - 1;

  enqueueEvent(
    state,
    "replication",
    `Node ${node.id} replicated entry ${entry} from ${message.from}.`,
  );
}

function handleVoteRequest(state: SimulationState, message: Message) {
  const node = state.nodes[message.to];
  const requestedTerm = message.payload?.term ?? 0;

  if (!node) {
    return;
  }

  if (requestedTerm > node.term) {
    node.term = requestedTerm;
    node.role = "follower";
    node.knownLeaderId = undefined;
    node.votedFor = undefined;
    node.votesReceived = [];
  }

  const voteGranted =
    requestedTerm >= node.term &&
    (node.votedFor === undefined || node.votedFor === message.from);

  if (voteGranted) {
    node.votedFor = message.from;
    node.electionTimeout = nextElectionDeadline(state.time, node.id, node.term);
    enqueueEvent(
      state,
      "election",
      `Node ${node.id} voted for ${message.from} in term ${requestedTerm}.`,
    );
  }

  enqueueMessage(state, {
    type: "voteResponse",
    from: node.id,
    to: message.from,
    deliverAt: state.time + getLatency(state, node.id, message.from),
    payload: {
      term: node.term,
      voteGranted,
    },
  });
}

function handleVoteResponse(state: SimulationState, message: Message) {
  const candidate = state.nodes[message.to];
  const responseTerm = message.payload?.term ?? 0;

  if (!candidate || candidate.role !== "candidate") {
    return;
  }

  if (responseTerm > candidate.term) {
    candidate.term = responseTerm;
    candidate.role = "follower";
    candidate.knownLeaderId = undefined;
    candidate.votedFor = undefined;
    candidate.votesReceived = [];
    candidate.electionTimeout = nextElectionDeadline(
      state.time,
      candidate.id,
      candidate.term,
    );
    enqueueEvent(
      state,
      "election",
      `Node ${candidate.id} stepped down after seeing a higher term.`,
    );
    return;
  }

  if (responseTerm < candidate.term || !message.payload?.voteGranted) {
    return;
  }

  if (!candidate.votesReceived.includes(message.from)) {
    candidate.votesReceived.push(message.from);
  }

  if (
    candidate.votesReceived.length >=
    majorityCount(Object.keys(state.nodes).length)
  ) {
    promoteToLeader(state, candidate);
  }
}

function handleClientWrite(state: SimulationState, message: Message) {
  const leader = state.nodes[message.to];
  const entry = message.payload?.entry;

  if (!leader || leader.role !== "leader" || typeof entry !== "number") {
    enqueueEvent(
      state,
      "failure",
      `Client write ${entry ?? "?"} arrived without a live leader.`,
    );
    return;
  }

  if (!leader.log.includes(entry)) {
    leader.log.push(entry);
  }

  leader.commitIndex = leader.log.length - 1;
  leader.knownLeaderId = leader.id;

  enqueueEvent(
    state,
    "replication",
    `Leader ${leader.id} accepted client write ${entry}.`,
  );

  for (const peer of Object.values(state.nodes)) {
    if (peer.id === leader.id) {
      continue;
    }

    enqueueMessage(state, {
      type: "append",
      from: leader.id,
      to: peer.id,
      deliverAt: state.time + getLatency(state, leader.id, peer.id),
      payload: {
        term: leader.term,
        leaderId: leader.id,
        entry,
        commitIndex: leader.commitIndex,
      },
    });
  }

  broadcastHeartbeat(state, leader.id);
}

function startElection(state: SimulationState, nodeId: string) {
  const node = state.nodes[nodeId];

  if (!node || node.status !== "up") {
    return;
  }

  node.role = "candidate";
  node.term += 1;
  node.knownLeaderId = undefined;
  node.votedFor = node.id;
  node.votesReceived = [node.id];
  node.electionTimeout = nextElectionDeadline(state.time, node.id, node.term);

  enqueueEvent(
    state,
    "election",
    `Node ${node.id} started an election for term ${node.term}.`,
  );

  for (const peer of Object.values(state.nodes)) {
    if (peer.id === node.id) {
      continue;
    }

    enqueueMessage(state, {
      type: "voteRequest",
      from: node.id,
      to: peer.id,
      deliverAt: state.time + getLatency(state, node.id, peer.id),
      payload: { term: node.term },
    });
  }
}

function promoteToLeader(state: SimulationState, node: SimNode) {
  node.role = "leader";
  node.knownLeaderId = node.id;
  node.votesReceived = [];
  node.heartbeatDueAt = state.time;

  enqueueEvent(
    state,
    "election",
    `Node ${node.id} became leader for term ${node.term}.`,
  );
  broadcastHeartbeat(state, node.id);
}

function broadcastHeartbeat(state: SimulationState, leaderId: string) {
  const leader = state.nodes[leaderId];

  if (!leader || leader.role !== "leader" || leader.status !== "up") {
    return;
  }

  leader.heartbeatDueAt = nextHeartbeatDue(state.time);

  for (const peer of Object.values(state.nodes)) {
    if (peer.id === leader.id) {
      continue;
    }

    enqueueMessage(state, {
      type: "heartbeat",
      from: leader.id,
      to: peer.id,
      deliverAt: state.time + getLatency(state, leader.id, peer.id),
      payload: {
        term: leader.term,
        leaderId,
        commitIndex: leader.commitIndex,
      },
    });
  }
}
