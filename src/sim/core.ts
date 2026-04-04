import type {
  SimNode,
  SimulationState,
} from "@/features/simulation/simulationTypes";

export const CLUSTER_NODE_IDS = ["A", "B", "C", "D", "E"] as const;
export const HEARTBEAT_INTERVAL = 3;
export const ELECTION_TIMEOUT_BASE = 6;
export const ELECTION_TIMEOUT_SPREAD = 4;
export const MAX_TIMELINE_EVENTS = 18;

export function cloneNode(node: SimNode): SimNode {
  return {
    ...node,
    log: [...node.log],
    votesReceived: [...node.votesReceived],
  };
}

export function cloneState(state: SimulationState): SimulationState {
  return {
    ...state,
    nodes: Object.fromEntries(
      Object.entries(state.nodes).map(([id, node]) => [id, cloneNode(node)]),
    ),
    messages: state.messages.map((message) => ({
      ...message,
      payload: message.payload ? { ...message.payload } : undefined,
    })),
    links: state.links.map((link) => ({ ...link })),
    events: state.events.map((event) => ({ ...event })),
  };
}
