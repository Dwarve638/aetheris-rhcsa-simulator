import { CommandHandler } from './types';
import { useSystemStore } from '../system/useSystemStore';

export const passwd: CommandHandler = ({ args, writeln, user }) => {
  const targetUser = args[0] || user;
  const sys = useSystemStore.getState();

  if (user !== 'root' && targetUser !== user) {
    writeln("passwd: You may not view or modify password information for other users.");
    return;
  }

  if (!sys.users[targetUser]) {
    writeln(`passwd: user '${targetUser}' does not exist`);
    return;
  }

  writeln(`Changing password for user ${targetUser}.`);
  writeln(`passwd: all authentication tokens updated successfully.`);
};
