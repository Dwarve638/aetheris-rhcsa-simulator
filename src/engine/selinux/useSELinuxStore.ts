import { create } from 'zustand';

export type SELinuxMode = 'Enforcing' | 'Permissive' | 'Disabled';

export interface PersistentFcontext {
  regex: string;
  context: string;
}

interface SELinuxState {
  mode: SELinuxMode;
  persistentFcontexts: PersistentFcontext[];
  setMode: (mode: SELinuxMode) => void;
  addPersistentFcontext: (regex: string, context: string) => void;
  removePersistentFcontext: (regex: string) => void;
  resetSELinux: (initialState?: any) => void;
}

const defaultFcontexts: PersistentFcontext[] = [
  { regex: '/var/www(/.*)?', context: 'system_u:object_r:httpd_sys_content_t:s0' },
  { regex: '/root(/.*)?', context: 'unconfined_u:object_r:admin_home_t:s0' },
  { regex: '/etc(/.*)?', context: 'system_u:object_r:etc_t:s0' },
  { regex: '/home(/.*)?', context: 'unconfined_u:object_r:user_home_dir_t:s0' }
];

export const useSELinuxStore = create<SELinuxState>((set) => ({
  mode: 'Enforcing',
  persistentFcontexts: defaultFcontexts,
  setMode: (mode) => set({ mode }),
  addPersistentFcontext: (regex, context) => set((s) => ({
     persistentFcontexts: [...s.persistentFcontexts.filter(f => f.regex !== regex), { regex, context }]
  })),
  removePersistentFcontext: (regex) => set((s) => ({
     persistentFcontexts: s.persistentFcontexts.filter(f => f.regex !== regex)
  })),
  resetSELinux: (initialState) => set({
     mode: initialState?.mode || 'Enforcing',
     persistentFcontexts: initialState?.persistentFcontexts || defaultFcontexts
  })
}));
