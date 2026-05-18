import { LabInitialState } from '../types/lab';
import { useFsStore } from '../fs/useFsStore';
import { useSystemStore } from '../system/useSystemStore';
import { useServiceStore } from '../system/useServiceStore';
import { useNetworkStore } from '../network/useNetworkStore';
import { useSELinuxStore } from '../selinux/useSELinuxStore';
import { useStorageStore } from '../storage/useStorageStore';

let backgroundHosts: Record<string, LabInitialState> = {};
let sshStack: Array<{ hostname: string; user: string }> = [];

export function resetHostManager(hosts?: Record<string, LabInitialState>) {
  backgroundHosts = hosts ? JSON.parse(JSON.stringify(hosts)) : {};
  sshStack = [];
}

export function getCurrentStateSnapshot(): LabInitialState {
  const fsState = useFsStore.getState();
  const sysState = useSystemStore.getState();
  const srvState = useServiceStore.getState();
  const netState = useNetworkStore.getState();
  const selinuxState = useSELinuxStore.getState();
  const storageState = useStorageStore.getState();

  return JSON.parse(JSON.stringify({
    fs: fsState.nodes,
    users: Object.values(sysState.users),
    groups: Object.keys(sysState.groups),
    services: Object.values(srvState.services),
    network: {
      hostname: netState.hostname,
      interfaces: netState.interfaces,
      routes: netState.routes,
      dns: netState.dns,
      connections: netState.connections,
    },
    selinux: {
      mode: selinuxState.mode,
      persistentFcontexts: selinuxState.persistentFcontexts,
    },
    storage: {
      disks: storageState.disks,
      partitions: storageState.partitions,
      filesystems: storageState.filesystems,
      mounts: storageState.mounts,
      pvs: storageState.pvs,
      vgs: storageState.vgs,
      lvs: storageState.lvs,
      fstab: storageState.fstab,
    }
  }));
}

export function applyStateSnapshot(state: LabInitialState, user: string = 'student') {
  useFsStore.getState().resetFs(state.fs ?? null);
  // Force user to whatever SSH logged in as
  useFsStore.setState({ user, group: user, cwd: user === 'root' ? '/root' : `/home/${user}` });
  
  useSystemStore.getState().resetSystem(state.users ?? null, state.groups ?? null);
  useServiceStore.getState().resetServices(state.services ?? null);
  useNetworkStore.getState().resetNetwork(state.network ?? null);
  useSELinuxStore.getState().resetSELinux(state.selinux ?? null);
  useStorageStore.getState().resetStorage(state.storage ?? null);
}

export function simulateSSH(targetHostname: string, targetUser: string): boolean {
  if (!backgroundHosts[targetHostname]) {
    return false; // Host down or doesn't exist
  }

  // Save current state to background
  const currentHostname = useNetworkStore.getState().hostname;
  const currentUser = useFsStore.getState().user;
  backgroundHosts[currentHostname] = getCurrentStateSnapshot();
  sshStack.push({ hostname: currentHostname, user: currentUser });

  // Load target state
  const targetState = backgroundHosts[targetHostname];
  applyStateSnapshot(targetState, targetUser);
  return true;
}

export function simulateExit(): boolean {
  if (sshStack.length === 0) {
    return false; // Not in an SSH session
  }

  // Save current state to background
  const currentHostname = useNetworkStore.getState().hostname;
  backgroundHosts[currentHostname] = getCurrentStateSnapshot();

  // Pop and load previous state
  const prevSession = sshStack.pop()!;
  const targetState = backgroundHosts[prevSession.hostname];
  
  if (targetState) {
    applyStateSnapshot(targetState, prevSession.user);
  }
  
  return true; 
}
