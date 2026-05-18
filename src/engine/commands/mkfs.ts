import { CommandHandler } from './types';
import { useStorageStore } from '../storage/useStorageStore';

export const mkfs: CommandHandler = ({ args, flags, writeln, user }) => {
  if (user !== 'root') { writeln("mkfs: Permission denied"); return; }

  const type = (flags['t'] as string) || 'xfs';
  const dev = args[0];

  if (!dev) {
    writeln("Usage: mkfs -t <type> <device>");
    return;
  }

  const store = useStorageStore.getState();
  const partName = dev.replace('/dev/', '');
  let sizeMb = 1000;

  if (store.partitions[partName]) {
    sizeMb = store.partitions[partName].sizeMb;
  } else if (store.lvs[dev]) {
    sizeMb = store.lvs[dev].sizeMb;
  } else {
    writeln(`mkfs: cannot access ${dev}: No such file or directory`);
    return;
  }

  if (type !== 'xfs' && type !== 'ext4') {
    writeln(`mkfs: ${type}: unsupported filesystem type`);
    return;
  }

  store.createFilesystem(dev, type as 'xfs' | 'ext4', sizeMb);
  writeln(`meta-data=${dev} isize=512    agcount=4, agsize=${Math.floor(sizeMb / 4)} blks`);
  writeln(`data     =                       bsize=4096   blocks=${Math.floor(sizeMb * 256)}, imaxpct=25`);
  writeln(`Discarding blocks...Done.`);
};

export const mkfs_xfs: CommandHandler = (ctx) =>
  mkfs({ ...ctx, flags: { ...ctx.flags, t: 'xfs' }, args: ctx.args });

export const mkfs_ext4: CommandHandler = (ctx) =>
  mkfs({ ...ctx, flags: { ...ctx.flags, t: 'ext4' }, args: ctx.args });
