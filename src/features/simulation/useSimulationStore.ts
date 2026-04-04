"use client";

import { create } from "zustand";
import { createInitialState } from "@/features/simulation/scenarios";
import {
  sendClientWrite,
  setNodeStatus,
  tick,
  toggleLinkConnectivity,
} from "@/features/simulation/simulationEngine";
import type { SimulationState } from "@/features/simulation/simulationTypes";
import { CLUSTER_NODE_IDS } from "@/sim/core";

const TICK_INTERVAL_MS = 650;
let intervalHandle: number | null = null;

interface SimulationStore {
  state: SimulationState;
  running: boolean;
  selectedNodeId: string;
  step: () => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  sendWrite: () => void;
  crashNode: (id: string) => void;
  restartNode: (id: string) => void;
  selectNode: (id: string) => void;
  toggleLink: (left: string, right: string) => void;
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  state: createInitialState(),
  running: false,
  selectedNodeId: CLUSTER_NODE_IDS[0],
  step: () => {
    set((current) => ({ state: tick(current.state) }));
  },
  start: () => {
    if (get().running) {
      return;
    }

    set({ running: true });
    ensureLoop();
  },
  pause: () => {
    stopLoop();
    set({ running: false });
  },
  reset: () => {
    stopLoop();
    set({
      state: createInitialState(),
      running: false,
      selectedNodeId: CLUSTER_NODE_IDS[0],
    });
  },
  sendWrite: () => {
    set((current) => ({ state: sendClientWrite(current.state) }));
  },
  crashNode: (id) => {
    set((current) => ({ state: setNodeStatus(current.state, id, "down") }));
  },
  restartNode: (id) => {
    set((current) => ({ state: setNodeStatus(current.state, id, "up") }));
  },
  selectNode: (id) => {
    set({ selectedNodeId: id });
  },
  toggleLink: (left, right) => {
    set((current) => ({
      state: toggleLinkConnectivity(current.state, left, right),
    }));
  },
}));

function ensureLoop() {
  if (intervalHandle !== null) {
    return;
  }

  intervalHandle = window.setInterval(() => {
    const store = useSimulationStore.getState();

    if (!store.running) {
      stopLoop();
      return;
    }

    store.step();
  }, TICK_INTERVAL_MS);
}

function stopLoop() {
  if (intervalHandle === null) {
    return;
  }

  window.clearInterval(intervalHandle);
  intervalHandle = null;
}
