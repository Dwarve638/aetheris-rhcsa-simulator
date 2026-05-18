import { CommandHandler } from './types';
import { useStorageStore } from '../storage/useStorageStore';

export const df: CommandHandler = ({ flags, writeln }) => {
  const store = useStorageStore.getState();
  writeln(`Filesystem     1K-blocks    Used Available Use% Mounted on`);
  store.mounts.forEach(m => {
     const fsData = store.filesystems[m.device];
     if (fsData) {
        const total = fsData.sizeMb * 1024;
        const used = Math.floor(total * 0.1);
        const avail = total - used;
        let tStr = total.toString();
        let uStr = used.toString();
        let aStr = avail.toString();
        if (flags['h']) {
           tStr = (fsData.sizeMb > 1024 ? (fsData.sizeMb/1024).toFixed(1) + 'G' : fsData.sizeMb + 'M');
           uStr = '100M';
           aStr = (fsData.sizeMb > 1024 ? (fsData.sizeMb/1024 - 0.1).toFixed(1) + 'G' : fsData.sizeMb - 100 + 'M');
        }
        writeln(`${m.device.padEnd(14)} ${tStr.padStart(10)} ${uStr.padStart(7)} ${aStr.padStart(9)}  10% ${m.mountPoint}`);
     }
  });
};
