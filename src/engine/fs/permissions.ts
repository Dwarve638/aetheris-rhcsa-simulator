import { FileSystemNode } from './useFsStore';
import { LinuxUser, LinuxGroup } from '../system/useSystemStore';

export function hasPermission(
  node: FileSystemNode,
  user: LinuxUser,
  systemGroups: Record<string, LinuxGroup>,
  accessType: 'r' | 'w' | 'x'
): boolean {
  if (user.username === 'root') return true;

  const perms = node.permissions.substring(1); 
  let offset = 6; 
  if (node.owner === user.username) {
    offset = 0; 
  } else if (node.group === systemGroups[user.gid]?.groupname || user.groups.includes(node.group)) {
    offset = 3; 
  }

  const relevantPerms = perms.substring(offset, offset + 3);
  
  if (accessType === 'r') return relevantPerms[0] === 'r';
  if (accessType === 'w') return relevantPerms[1] === 'w';
  if (accessType === 'x') return relevantPerms[2] === 'x';
  
  return false;
}

export function canWriteInDir(
  fsState: any,
  systemState: any,
  dirPath: string
): boolean {
  const user = systemState.users[fsState.user];
  if (!user || user.username === 'root') return true;
  
  const node = fsState.nodes[dirPath];
  if (!node) return false;
  return hasPermission(node, user, systemState.groups, 'w') && hasPermission(node, user, systemState.groups, 'x');
}
