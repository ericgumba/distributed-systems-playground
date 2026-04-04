import type {
  Message,
  NetworkLink,
  SimulationState,
} from "@/features/simulation/simulationTypes";

export function createBidirectionalLinks(nodeIds: string[]): NetworkLink[] {
  const links: NetworkLink[] = [];

  for (let index = 0; index < nodeIds.length; index += 1) {
    for (let peerIndex = index + 1; peerIndex < nodeIds.length; peerIndex += 1) {
      const from = nodeIds[index];
      const to = nodeIds[peerIndex];
      const latency = 2 + ((index + peerIndex) % 3);

      links.push({ from, to, connected: true, latency });
      links.push({ from: to, to: from, connected: true, latency });
    }
  }

  return links;
}

export function getLink(state: SimulationState, from: string, to: string) {
  return state.links.find((link) => link.from === from && link.to === to);
}

export function getLatency(state: SimulationState, from: string, to: string) {
  return getLink(state, from, to)?.latency ?? 2;
}

export function canDeliverMessage(state: SimulationState, message: Message) {
  if (message.from === "client") {
    return state.nodes[message.to]?.status === "up";
  }

  const sender = state.nodes[message.from];
  const recipient = state.nodes[message.to];
  const link = getLink(state, message.from, message.to);

  return Boolean(
    sender &&
      recipient &&
      link &&
      sender.status === "up" &&
      recipient.status === "up" &&
      link.connected,
  );
}

export function getUndirectedLinks(links: NetworkLink[]) {
  return links.filter((link) => link.from.localeCompare(link.to) < 0);
}
