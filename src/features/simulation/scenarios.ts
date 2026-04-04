import type {
  SimNode,
  SimulationState,
} from "@/features/simulation/simulationTypes";
import { CLUSTER_NODE_IDS } from "@/sim/core";
import { createBidirectionalLinks } from "@/sim/network";
import { nextElectionDeadline } from "@/sim/node";

function createNode(id: string): SimNode {
  return {
    id,
    role: "follower",
    status: "up",
    term: 0,
    log: [],
    commitIndex: -1,
    electionTimeout: nextElectionDeadline(0, id, 0),
    heartbeatDueAt: 0,
    votesReceived: [],
  };
}

export function createInitialState(): SimulationState {
  return {
    time: 0,
    nodes: Object.fromEntries(
      CLUSTER_NODE_IDS.map((id) => [id, createNode(id)]),
    ),
    messages: [],
    links: createBidirectionalLinks([...CLUSTER_NODE_IDS]),
    events: [
      {
        id: "evt-0",
        time: 0,
        tone: "info",
        summary:
          "Cluster seeded with five followers. Step the clock to watch the first election emerge.",
      },
    ],
    nextMessageId: 0,
    nextEventId: 1,
    nextClientValue: 1,
  };
}
