import { CommandHandler } from './types';
import { useSystemStore } from '../system/useSystemStore';

export const groups: CommandHandler = ({ args, writeln, user }) => {
  const sys = useSystemStore.getState();
  const targetUser = args[0] || user;
  const u = sys.users[targetUser];

  if (!u) {
    writeln(`groups: '${targetUser}': no such user`);
    return;
  }

  writeln(`${u.username} : ${u.groups.join(' ')}`);
};
