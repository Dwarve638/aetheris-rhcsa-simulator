import { create } from 'zustand';

interface TerminalState {
  history: string[];
  resetCounter: number;
  addToHistory: (line: string) => void;
  clearHistory: () => void;
  triggerReset: () => void;
}

export const useTerminalStore = create<TerminalState>((set) => ({
  history: [],
  resetCounter: 0,
  addToHistory: (line) => set((state) => ({ history: [...state.history, line] })),
  clearHistory: () => set({ history: [] }),
  triggerReset: () => set((state) => ({ history: [], resetCounter: state.resetCounter + 1 })),
}));
