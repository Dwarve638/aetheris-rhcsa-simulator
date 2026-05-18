import { create } from 'zustand';

export interface LinuxUser {
  username: string;
  uid: number;
  gid: number;
  groups: string[];
  home: string;
  shell: string;
  shadowMax?: number;
}

export interface LinuxGroup {
  groupname: string;
  gid: number;
}

interface SystemState {
  users: Record<string, LinuxUser>;
  groups: Record<string, LinuxGroup>;
  addUser: (user: LinuxUser) => void;
  addGroup: (group: LinuxGroup) => void;
  removeUser: (username: string) => void;
  removeGroup: (groupname: string) => void;
  addUserToGroup: (username: string, groupname: string) => void;
  updateUser: (username: string, updates: Partial<LinuxUser>) => void;
  resetSystem: (users: any, groups: any) => void;
}

const defaultGroups: Record<string, LinuxGroup> = {
  'root': { groupname: 'root', gid: 0 },
  'wheel': { groupname: 'wheel', gid: 10 },
  'student': { groupname: 'student', gid: 1000 },
};

const defaultUsers: Record<string, LinuxUser> = {
  'root': { username: 'root', uid: 0, gid: 0, groups: ['root'], home: '/root', shell: '/bin/bash' },
  'student': { username: 'student', uid: 1000, gid: 1000, groups: ['student', 'wheel'], home: '/home/student', shell: '/bin/bash' },
};

function normalizeGroups(input: any): Record<string, LinuxGroup> {
  if (!input) return {};
  if (Array.isArray(input)) {
    const result: Record<string, LinuxGroup> = {};
    input.forEach((g: any, i: number) => {
      if (typeof g === 'string') {
        result[g] = { groupname: g, gid: 1000 + i };
      } else if (g?.groupname) {
        result[g.groupname] = { groupname: g.groupname, gid: g.gid ?? 1000 + i };
      }
    });
    return result;
  }
  const result: Record<string, LinuxGroup> = {};
  Object.values(input).forEach((g: any) => {
    if (g?.groupname) result[g.groupname] = { groupname: g.groupname, gid: g.gid ?? 1000 };
  });
  return result;
}

function normalizeUsers(input: any): Record<string, LinuxUser> {
  if (!input) return {};
  const arr: any[] = Array.isArray(input) ? input : Object.values(input);
  const result: Record<string, LinuxUser> = {};
  arr.forEach((u: any) => {
    if (!u) return;
    const name = u.username ?? u.name;
    if (!name) return;
    result[name] = {
      username: name,
      uid: u.uid,
      gid: u.gid,
      groups: u.groups || [],
      home: u.home ?? (name === 'root' ? '/root' : `/home/${name}`),
      shell: u.shell ?? '/bin/bash',
      shadowMax: u.shadowMax,
    };
  });
  return result;
}

export const useSystemStore = create<SystemState>((set) => ({
  users: defaultUsers,
  groups: defaultGroups,
  addUser: (user) => set((state) => ({ users: { ...state.users, [user.username]: user } })),
  addGroup: (group) => set((state) => ({ groups: { ...state.groups, [group.groupname]: group } })),
  removeUser: (username) => set((state) => {
    const next = { ...state.users };
    delete next[username];
    return { users: next };
  }),
  removeGroup: (groupname) => set((state) => {
    const next = { ...state.groups };
    delete next[groupname];
    return { groups: next };
  }),
  addUserToGroup: (username, groupname) => set((state) => {
    const user = state.users[username];
    if (!user) return state;
    if (user.groups.includes(groupname)) return state;
    return {
      users: {
        ...state.users,
        [username]: { ...user, groups: [...user.groups, groupname] }
      }
    };
  }),
  updateUser: (username, updates) => set((state) => {
    const user = state.users[username];
    if (!user) return state;
    return {
      users: { ...state.users, [username]: { ...user, ...updates } }
    };
  }),
  resetSystem: (users, groups) => {
    const newGroups: Record<string, LinuxGroup> = { ...defaultGroups, ...normalizeGroups(groups) };
    const newUsers: Record<string, LinuxUser> = { ...defaultUsers, ...normalizeUsers(users) };
    set({ users: newUsers, groups: newGroups });
  }
}));
