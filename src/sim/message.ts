import type {
  Message,
  MessagePayload,
  MessageType,
} from "@/features/simulation/simulationTypes";

interface BuildMessageInput {
  type: MessageType;
  from: string;
  to: string;
  deliverAt: number;
  payload?: MessagePayload;
}

export function buildMessage(id: number, input: BuildMessageInput): Message {
  return {
    id: `msg-${id}`,
    ...input,
  };
}

export function sortMessages(messages: Message[]) {
  return [...messages].sort((left, right) => {
    if (left.deliverAt !== right.deliverAt) {
      return left.deliverAt - right.deliverAt;
    }

    return left.id.localeCompare(right.id);
  });
}
