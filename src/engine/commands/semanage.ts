import { CommandHandler } from './types';
import { useSELinuxStore } from '../selinux/useSELinuxStore';

export const semanage: CommandHandler = ({ args, flags, writeln, user }) => {
  if (user !== 'root') { writeln("semanage: Permission denied"); return; }
  if (args[0] !== 'fcontext') { writeln("semanage: only fcontext is supported in simulator"); return; }
  const sys = useSELinuxStore.getState();

  if (flags['a']) {
     const type = flags['t'] as string;
     if (!type) { writeln("semanage: -t <type> is required"); return; }
     const regex = args[1];
     if (!regex) { writeln("semanage: regex required"); return; }
     sys.addPersistentFcontext(regex, `system_u:object_r:${type}:s0`);
  } else if (flags['d']) {
     const regex = args[1];
     sys.removePersistentFcontext(regex);
  } else if (flags['l']) {
     sys.persistentFcontexts.forEach(f => {
        writeln(`${f.regex.padEnd(40)} ${f.context}`);
     });
  } else {
     writeln("semanage fcontext: requires -a, -d, or -l");
  }
};
