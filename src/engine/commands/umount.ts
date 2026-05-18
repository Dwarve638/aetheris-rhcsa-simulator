import { CommandHandler } from './types';
import { useStorageStore } from '../storage/useStorageStore';
import { resolvePath } from '../fs/pathUtils';

export const umount: CommandHandler = ({ args, cwd, writeln, user }) => {
  if (user !== 'root') { writeln("umount: only root can use umount"); return; }
  if (args.length === 0) { writeln("Usage: umount [dir]"); return; }
  const mnt = resolvePath(cwd, args[0]);
  const store = useStorageStore.getState();
  const mount = store.mounts.find(m => m.mountPoint === mnt);
  if (!mount) { writeln(`umount: ${mnt}: not mounted.`); return; }
  store.umount(mnt);
};
