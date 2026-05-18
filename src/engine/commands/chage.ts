import { CommandHandler } from './types';
import { useSystemStore } from '../system/useSystemStore';

export const chage: CommandHandler = ({ args, flags, writeln, user }) => {
  if (user !== 'root') { writeln("Permission denied"); return; }
  const username = args[args.length - 1];
  const sys = useSystemStore.getState();
  if (!username || !sys.users[username]) {
     writeln(`chage: user '${username}' does not exist`);
     return;
  }
  
  if (flags['M']) {
     const maxDays = Number(flags['M']);
     sys.updateUser(username, { shadowMax: maxDays });
     writeln(`Password aging updated for ${username}.`);
  } else {
     writeln(`Minimum: 0`);
     writeln(`Maximum: ${sys.users[username].shadowMax || 99999}`);
     writeln(`Warning: 7`);
  }
};
