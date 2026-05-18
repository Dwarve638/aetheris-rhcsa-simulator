import { CommandHandler } from './types';
import { useStorageStore } from '../storage/useStorageStore';
import { useFsStore } from '../fs/useFsStore';
import { resolvePath } from '../fs/pathUtils';

export const mount: CommandHandler = ({ args, flags, cwd, writeln, user }) => {
  const store = useStorageStore.getState();
  const fs = useFsStore.getState();

  if (args.length === 0 && !flags['a']) {
     store.mounts.forEach(m => {
        writeln(`${m.device} on ${m.mountPoint} type ${m.type} (rw,relatime)`);
     });
     return;
  }

  if (user !== 'root') { writeln("mount: only root can use mount"); return; }

  if (flags['a']) {
     const fstabNode = fs.nodes['/etc/fstab'];
     if (fstabNode && fstabNode.content) {
        const lines = fstabNode.content.split('\n');
        lines.forEach(line => {
           if (line.trim() === '' || line.startsWith('#')) return;
           const parts = line.split(/\s+/);
           if (parts.length >= 3) {
              let dev = parts[0];
              const mnt = parts[1];
              const t = parts[2];
              if (dev.startsWith('UUID=')) {
                 const uuid = dev.split('=')[1];
                 const matchingFs = Object.values(store.filesystems).find(f => f.uuid === uuid);
                 if (matchingFs) dev = matchingFs.device;
              }
              if (fs.nodes[mnt]) {
                 store.mount(dev, mnt, t);
              }
           }
        });
     }
     return;
  }

  if (args.length < 2) { writeln("Usage: mount [device] [dir]"); return; }
  const dev = args[0];
  const mnt = resolvePath(cwd, args[1]);

  if (!fs.nodes[mnt]) { writeln(`mount: ${mnt}: mount point does not exist.`); return; }
  if (fs.nodes[mnt].type !== 'directory') { writeln(`mount: ${mnt}: not a directory.`); return; }

  const fsData = store.filesystems[dev];
  if (!fsData) { writeln(`mount: ${dev}: wrong fs type, bad option, bad superblock`); return; }

  store.mount(dev, mnt, fsData.type);
};
