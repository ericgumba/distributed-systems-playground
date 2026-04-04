export type NodeRole = "leader" | "follower" | "candidate";
export type NodeStatus = "up" | "down";
export type MessageType =
  | "heartbeat"
  | "append"
  | "voteRequest"
  | "voteResponse"
  | "clientWrite";

export interface MessagePayload {
  term?: number;
  leaderId?: string;
  voteGranted?: boolean;
  entry?: number;
  commitIndex?: number;
}

export interface SimNode {
  id: string;
  role: NodeRole;
  status: NodeStatus;
  term: number;
  log: number[];
  commitIndex: number;
  knownLeaderId?: string;
  electionTimeout: number;
  heartbeatDueAt: number;
  votedFor?: string;
  votesReceived: string[];
}

export interface Message {
  id: string;
  type: MessageType;
  from: string;
  to: string;
  payload?: MessagePayload;
  deliverAt: number;
}

export interface NetworkLink {
  from: string;
  to: string;
  connected: boolean;
  latency: number;
}

export interface SimulationEvent {
  id: string;
  time: number;
  tone: "info" | "election" | "replication" | "failure" | "network";
  summary: string;
}

export interface SimulationState {
  time: number;
  nodes: Record<string, SimNode>;
  messages: Message[];
  links: NetworkLink[];
  events: SimulationEvent[];
  nextMessageId: number;
  nextEventId: number;
  nextClientValue: number;
}
