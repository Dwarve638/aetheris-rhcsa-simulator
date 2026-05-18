import { CommandHandler } from './types';
import { useStorageStore } from '../storage/useStorageStore';

export const lsblk: CommandHandler = ({ writeln }) => {
  const store = useStorageStore.getState();
  writeln(`NAME            MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS`);
  Object.values(store.disks).forEach(d => {
     writeln(`${d.name.padEnd(15)} 252:0    0 ${d.sizeMb/1024}G  0 disk `);
     const parts = Object.values(store.partitions).filter(p => p.disk === d.name);
     parts.forEach(p => {
        const devicePath = `/dev/${p.name}`;
        const mount = store.mounts.find(m => m.device === devicePath);
        writeln(`├─${p.name.padEnd(13)} 252:1    0 ${p.sizeMb/1024}G  0 part ${mount ? mount.mountPoint : ''}`);
        
        const lvs = Object.values(store.lvs).filter(lv => {
           const vg = store.vgs[lv.vg];
           if (!vg) return false;
           const pv = Object.values(store.pvs).find(pv => pv.vg === vg.name && pv.name === devicePath);
           return pv;
        });
        lvs.forEach(lv => {
           const lvMount = store.mounts.find(m => m.device === lv.path);
           writeln(`│ └─${(lv.vg + '-' + lv.name).padEnd(11)} 253:0    0 ${lv.sizeMb/1024}G  0 lvm  ${lvMount ? lvMount.mountPoint : ''}`);
        });
     });
  });
};
