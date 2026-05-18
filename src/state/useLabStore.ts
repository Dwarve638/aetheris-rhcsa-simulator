import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import lab01 from '@/data/labs/lab-01.json';
import lab02 from '@/data/labs/lab-02.json';
import lab03 from '@/data/labs/lab-03.json';
import lab04 from '@/data/labs/lab-04.json';
import lab05 from '@/data/labs/lab-05.json';
import lab06 from '@/data/labs/lab-06.json';
import lab07 from '@/data/labs/lab-07.json';
import lab08 from '@/data/labs/lab-08.json';
import lab09 from '@/data/labs/lab-09.json';
import lab10 from '@/data/labs/lab-10.json';

import { runValidators } from '@/engine/validators';
import { validateLab } from '@/engine/types/lab';
import { useFsStore } from '@/engine/fs/useFsStore';
import { useSystemStore } from '@/engine/system/useSystemStore';
import { useServiceStore } from '@/engine/system/useServiceStore';
import { useNetworkStore } from '@/engine/network/useNetworkStore';
import { useSELinuxStore } from '@/engine/selinux/useSELinuxStore';
import { useStorageStore } from '@/engine/storage/useStorageStore';
import { useTerminalStore } from '@/state/useTerminalStore';
import { resetHostManager } from '@/engine/system/hostManager';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const LABS: Record<string, any> = {
  'lab-01': lab01,
  'lab-02': lab02,
  'lab-03': lab03,
  'lab-04': lab04,
  'lab-05': lab05,
  'lab-06': lab06,
  'lab-07': lab07,
  'lab-08': lab08,
  'lab-09': lab09,
  'lab-10': lab10,
};

interface LabState {
  currentLabId: string | null;
  labData: any | null;
  objectives: any[];
  hintIndex: number;
  completedLabs: string[];
  showFullSyntax: boolean;
  revealedQuestions: number[];
  dynamicConcepts: { question: string; answer: string; isError?: boolean }[];

  loadLab: (id: string) => void;
  checkObjectives: () => void;
  resetLab: () => void;
  showNextHint: () => void;
  setShowFullSyntax: (show: boolean) => void;
  revealQuestion: (index: number) => void;
  setDynamicConcepts: (concepts: { question: string; answer: string; isError?: boolean }[]) => void;
}

function applyLabState(data: any): void {
  const init = data.initialState ?? {};
  useFsStore.getState().resetFs(init.fs ?? null);
  useSystemStore.getState().resetSystem(init.users ?? null, init.groups ?? null);
  useServiceStore.getState().resetServices(init.services ?? null);
  useNetworkStore.getState().resetNetwork(init.network ?? null);
  useSELinuxStore.getState().resetSELinux(init.selinux ?? null);
  useStorageStore.getState().resetStorage(init.storage ?? null);
  resetHostManager(data.hosts);
  useTerminalStore.getState().triggerReset();
}

const DEFAULT_DYNAMIC_CONCEPTS = [{
  question: "System Online",
  answer: "The Linux simulation environment has booted successfully and is awaiting operator instructions.",
  analogy: "JARVIS operational interface initialized. Waiting for protocol execution."
}];

export const useLabStore = create<LabState>()(
  persist(
    (set, get) => ({
      currentLabId: 'lab-01',
      labData: lab01,
      objectives: (lab01 as any).objectives.map((o: any) => ({ ...o, completed: false })),
      hintIndex: -1,
      completedLabs: [],
      showFullSyntax: false,
      revealedQuestions: [],
      dynamicConcepts: DEFAULT_DYNAMIC_CONCEPTS,

      loadLab: (id) => {
        const data = LABS[id];
        if (!data) return;

        const errors = validateLab(data);
        if (errors.length > 0) {
          console.error(`Lab "${id}" failed schema validation:`, errors);
          return;
        }

        applyLabState(data);

        set({
          currentLabId: id,
          labData: data,
          objectives: (data as any).objectives.map((o: any) => ({ ...o, completed: false })),
          hintIndex: -1,
          showFullSyntax: false,
          revealedQuestions: [],
          dynamicConcepts: DEFAULT_DYNAMIC_CONCEPTS,
        });
      },

      checkObjectives: () => {
        const { objectives, currentLabId, completedLabs } = get();
        if (!currentLabId) return;

        let changed = false;

        const fsState = useFsStore.getState();
        const systemState = useSystemStore.getState();
        const serviceState = useServiceStore.getState();
        const networkState = useNetworkStore.getState();
        const selinuxState = useSELinuxStore.getState();
        const storageState = useStorageStore.getState();

        const newObjectives = objectives.map((obj) => {
          if (obj.completed) return obj;
          const isCompleted = runValidators(
            obj.validator, obj.validatorParams,
            fsState, systemState, serviceState, networkState, selinuxState, storageState
          );
          if (isCompleted) changed = true;
          return { ...obj, completed: isCompleted };
        });

        if (changed) {
          const allCompleted = newObjectives.every(o => o.completed);
          const newCompletedLabs = [...completedLabs];
          if (allCompleted && !completedLabs.includes(currentLabId)) {
            newCompletedLabs.push(currentLabId);
          }
          set({ objectives: newObjectives, completedLabs: newCompletedLabs });
        }
      },

      resetLab: () => {
        const { currentLabId } = get();
        if (!currentLabId) return;

        const data = LABS[currentLabId];
        if (!data) return;

        applyLabState(data);

        set({
          objectives: (data as any).objectives.map((o: any) => ({ ...o, completed: false })),
          hintIndex: -1,
          showFullSyntax: false,
          revealedQuestions: [],
          dynamicConcepts: DEFAULT_DYNAMIC_CONCEPTS,
        });
      },

      showNextHint: () => {
        set((state) => {
          const maxHints = state.labData?.hints?.length ?? 0;
          if (state.hintIndex < maxHints - 1) {
            return { hintIndex: state.hintIndex + 1 };
          }
          return state;
        });
      },

      setShowFullSyntax: (show) => set({ showFullSyntax: show }),

      revealQuestion: (index) => set((state) => ({
        revealedQuestions: state.revealedQuestions.includes(index)
          ? state.revealedQuestions
          : [...state.revealedQuestions, index]
      })),

      setDynamicConcepts: (concepts) => set({ dynamicConcepts: concepts }),
    }),
    {
      name: 'rhcsa-lab-storage',
      partialize: (state) => ({ completedLabs: state.completedLabs }),
    }
  )
);
