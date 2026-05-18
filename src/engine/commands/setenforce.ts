import { CommandHandler } from './types';
import { useSELinuxStore } from '../selinux/useSELinuxStore';

export const setenforce: CommandHandler = ({ args, writeln, user }) => {
  if (user !== 'root') { writeln("setenforce: Permission denied"); return; }
  if (args.length === 0) { writeln("usage:  setenforce [ Enforcing | Permissive | 1 | 0 ]"); return; }
  const mode = args[0];
  const sys = useSELinuxStore.getState();
  if (mode === '1' || mode.toLowerCase() === 'enforcing') sys.setMode('Enforcing');
  else if (mode === '0' || mode.toLowerCase() === 'permissive') sys.setMode('Permissive');
  else writeln(`setenforce: invalid mode: ${mode}`);
};
