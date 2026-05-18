import { CommandHandler } from './types';
import { useStorageStore } from '../storage/useStorageStore';

export const fdisk: CommandHandler = ({ args, writeln, user }) => {
  if (user !== 'root') { writeln("fdisk: Permission denied"); return; }
  if (args.length === 0) { writeln("Usage: fdisk [device]"); return; }
  const devPath = args[0];
  const diskName = devPath.replace('/dev/', '');
  const store = useStorageStore.getState();
  if (!store.disks[diskName]) {
     writeln(`fdisk: cannot open ${devPath}: No such file or directory`);
     return;
  }
  const partName = `${diskName}1`;
  store.createPartition(partName, diskName, store.disks[diskName].sizeMb);
  writeln(`Created a new partition 1 of type 'Linux' and of size ${store.disks[diskName].sizeMb/1024} GiB.`);
  writeln(`The partition table has been altered.`);
  writeln(`Calling ioctl() to re-read partition table.`);
  writeln(`Syncing disks.`);
};
