import type {
  Message,
  MessagePayload,
  MessageType,
  SimulationEvent,
  SimulationState,
} from "@/features/simulation/simulationTypes";
import { MAX_TIMELINE_EVENTS } from "@/sim/core";
import { buildMessage, sortMessages } from "@/sim/message";

interface EnqueueMessageInput {
  type: MessageType;
  from: string;
  to: string;
  deliverAt: number;
  payload?: MessagePayload;
}

export function enqueueEvent(
  state: SimulationState,
  tone: SimulationEvent["tone"],
  summary: string,
) {
  state.events = [
    {
      id: `evt-${state.nextEventId}`,
      time: state.time,
      tone,
      summary,
    },
    ...state.events,
  ].slice(0, MAX_TIMELINE_EVENTS);
  state.nextEventId += 1;

  return state;
}

export function enqueueMessage(state: SimulationState, input: EnqueueMessageInput) {
  state.messages = sortMessages([
    ...state.messages,
    buildMessage(state.nextMessageId, input),
  ]);
  state.nextMessageId += 1;

  return state;
}

export function dequeueDeliverableMessages(state: SimulationState) {
  const delivered: Message[] = [];
  const remaining: Message[] = [];

  for (const message of state.messages) {
    if (message.deliverAt <= state.time) {
      delivered.push(message);
      continue;
    }

    remaining.push(message);
  }

  return { delivered, remaining };
}
