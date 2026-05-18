import { CommandHandler } from './types';
import { useSystemStore } from '../system/useSystemStore';

export const id: CommandHandler = ({ args, writeln, user }) => {
  const sys = useSystemStore.getState();
  const targetUser = args[0] || user;
  const u = sys.users[targetUser];

  if (!u) {
    writeln(`id: '${targetUser}': no such user`);
    return;
  }

  const primaryGroup = sys.groups[u.gid]?.groupname || u.groups[0];
  const groupsStr = u.groups.map(g => {
    const gObj = sys.groups[g] || Object.values(sys.groups).find(sg => sg.groupname === g);
    return `${gObj?.gid || 1000}(${g})`;
  }).join(',');

  writeln(`uid=${u.uid}(${u.username}) gid=${u.gid}(${primaryGroup}) groups=${groupsStr}`);
};
