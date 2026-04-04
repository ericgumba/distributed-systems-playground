import type { SimNode } from "@/features/simulation/simulationTypes";
import {
  ELECTION_TIMEOUT_BASE,
  ELECTION_TIMEOUT_SPREAD,
  HEARTBEAT_INTERVAL,
} from "@/sim/core";

export function nextElectionDeadline(
  now: number,
  nodeId: string,
  term: number,
) {
  const alphabetOffset = nodeId.toUpperCase().charCodeAt(0) - 64;

  return (
    now +
    ELECTION_TIMEOUT_BASE +
    (alphabetOffset % ELECTION_TIMEOUT_SPREAD) +
    (term % 2)
  );
}

export function nextHeartbeatDue(now: number) {
  return now + HEARTBEAT_INTERVAL;
}

export function getLeaderId(nodes: Record<string, SimNode>) {
  return Object.values(nodes).find(
    (node) => node.role === "leader" && node.status === "up",
  )?.id;
}

export function majorityCount(nodeCount: number) {
  return Math.floor(nodeCount / 2) + 1;
}
