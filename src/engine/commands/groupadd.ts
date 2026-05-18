import { CommandHandler } from './types';
import { useSystemStore } from '../system/useSystemStore';
import { requireRoot } from './requireRoot';

export const groupadd: CommandHandler = ({ args, writeln, user }) => {
  if (!requireRoot(user, 'groupadd', writeln)) return;
  if (args.length === 0) {
    writeln("groupadd: missing operand");
    return;
  }
  const groupname = args[0];
  const sys = useSystemStore.getState();

  if (sys.groups[groupname]) {
    writeln(`groupadd: group '${groupname}' already exists`);
    return;
  }

  sys.addGroup({
    groupname,
    gid: Math.floor(Math.random() * 1000) + 1000
  });
};
