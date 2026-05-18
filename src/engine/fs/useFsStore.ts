import { create } from 'zustand';
import { getMatchContext } from '../selinux/selinuxUtils';

export type NodeType = 'file' | 'directory' | 'symlink';

export interface FileSystemNode {
  name: string;
  type: NodeType;
  owner: string;
  group: string;
  permissions: string;
  content?: string;
  selinuxContext?: string;
}

interface FsState {
  cwd: string;
  user: string;
  group: string;
  nodes: Record<string, FileSystemNode>;
  setCwd: (path: string) => void;
  addNode: (path: string, node: FileSystemNode) => void;
  removeNode: (path: string) => void;
  resetFs: (customNodes?: Record<string, FileSystemNode> | null) => void;
}

const initialNodes: Record<string, FileSystemNode> = {
  '/': { name: '/', type: 'directory', owner: 'root', group: 'root', permissions: 'drwxr-xr-x', selinuxContext: 'system_u:object_r:root_t:s0' },
  '/home': { name: 'home', type: 'directory', owner: 'root', group: 'root', permissions: 'drwxr-xr-x', selinuxContext: 'system_u:object_r:home_root_t:s0' },
  '/home/student': { name: 'student', type: 'directory', owner: 'student', group: 'student', permissions: 'drwx------', selinuxContext: 'unconfined_u:object_r:user_home_dir_t:s0' },
  '/etc': { name: 'etc', type: 'directory', owner: 'root', group: 'root', permissions: 'drwxr-xr-x', selinuxContext: 'system_u:object_r:etc_t:s0' },
};

export const useFsStore = create<FsState>((set) => ({
  cwd: '/home/student',
  user: 'student',
  group: 'student',
  nodes: initialNodes,
  setCwd: (path) => set({ cwd: path }),
  addNode: (path, node) => set((state) => {
    const n = { ...node };
    if (!n.selinuxContext) {
      n.selinuxContext = getMatchContext(path);
    }
    return { nodes: { ...state.nodes, [path]: n } };
  }),
  removeNode: (path) => set((state) => {
    const newNodes = { ...state.nodes };
    delete newNodes[path];
    return { nodes: newNodes };
  }),
  resetFs: (customNodes) => {
    set({
      nodes: customNodes || initialNodes,
      cwd: '/home/student',
      user: 'student',
      group: 'student',
    });
  }
}));
