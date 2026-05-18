import { CommandHandler } from './types';
import { useSystemStore } from '../system/useSystemStore';

export const usermod: CommandHandler = ({ args, flags, writeln, user }) => {
  if (user !== 'root') {
    writeln("usermod: Permission denied.");
    return;
  }

  if (args.length === 0) {
    writeln("usermod: invalid number of arguments");
    return;
  }

  const targetUser = args[args.length - 1];
  const sys = useSystemStore.getState();

  if (!sys.users[targetUser]) {
    writeln(`usermod: user '${targetUser}' does not exist`);
    return;
  }

  if (flags['a'] && typeof flags['G'] === 'string') {
    const groups = flags['G'].split(',');
    for (const g of groups) {
      if (!sys.groups[g]) {
        writeln(`usermod: group '${g}' does not exist`);
        continue;
      }
      sys.addUserToGroup(targetUser, g);
    }
  } else {
    writeln("usermod: simulator only supports -aG for now.");
  }
};
