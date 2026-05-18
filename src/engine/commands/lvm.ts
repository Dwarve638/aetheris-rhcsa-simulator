import { CommandHandler } from './types';
import { useStorageStore } from '../storage/useStorageStore';

export const pvcreate: CommandHandler = ({ args, writeln, user }) => {
  if (user !== 'root') { writeln("Permission denied"); return; }
  if (args.length === 0) { writeln("Usage: pvcreate [device]"); return; }
  const store = useStorageStore.getState();
  args.forEach(dev => {
     store.createPV(dev);
     writeln(`Physical volume "${dev}" successfully created.`);
  });
};

export const vgcreate: CommandHandler = ({ args, writeln, user }) => {
  if (user !== 'root') { writeln("Permission denied"); return; }
  if (args.length < 2) { writeln("Usage: vgcreate [vgname] [device...]"); return; }
  const vg = args[0];
  const pvs = args.slice(1);
  const store = useStorageStore.getState();
  store.createVG(vg, pvs);
  writeln(`Volume group "${vg}" successfully created`);
};

export const lvcreate: CommandHandler = ({ args, flags, writeln, user }) => {
  if (user !== 'root') { writeln("Permission denied"); return; }
  let name = flags['n'] as string;
  let sizeStr = flags['L'] as string;
  let extents = flags['l'] as string;
  let vg = args[0];
  
  if (!name || !vg) { writeln("Usage: lvcreate -n <name> -L <size> <vg>"); return; }
  
  let sizeMb = 1024;
  if (sizeStr) {
     if (sizeStr.endsWith('G')) sizeMb = parseInt(sizeStr) * 1024;
     if (sizeStr.endsWith('M')) sizeMb = parseInt(sizeStr);
  } else if (extents === '100%FREE' || extents === '+100%FREE') {
     const store = useStorageStore.getState();
     const vgData = store.vgs[vg];
     if (vgData) sizeMb = vgData.freeMb;
  }
  
  const store = useStorageStore.getState();
  store.createLV(name, vg, sizeMb);
  writeln(`Logical volume "${name}" created.`);
};

export const lvextend: CommandHandler = ({ args, flags, writeln, user }) => {
  if (user !== 'root') { writeln("Permission denied"); return; }
  let sizeStr = flags['L'] as string; 
  let extents = flags['l'] as string;
  let resize = flags['r'] || flags['resizefs'];
  let lvPath = args[0];
  
  const store = useStorageStore.getState();
  const lv = store.lvs[lvPath];
  if (!lv) { writeln(`lvextend: Logical volume ${lvPath} not found.`); return; }
  const vgData = store.vgs[lv.vg];

  let addMb = 0;
  if (sizeStr && sizeStr.startsWith('+')) {
     let num = parseInt(sizeStr.substring(1));
     if (sizeStr.endsWith('G')) addMb = num * 1024;
     if (sizeStr.endsWith('M')) addMb = num;
  } else if (extents === '+100%FREE' || extents === '100%FREE') {
     addMb = vgData.freeMb;
  }

  if (addMb > 0) {
     store.extendLV(lvPath, addMb);
     writeln(`Size of logical volume ${lv.vg}/${lv.name} changed from ${lv.sizeMb/1024} GiB to ${(lv.sizeMb + addMb)/1024} GiB.`);
     writeln(`Logical volume ${lv.vg}/${lv.name} successfully resized.`);
     if (resize) {
         store.createFilesystem(lvPath, 'xfs', lv.sizeMb + addMb);
         writeln(`meta-data=${lvPath} isize=512    agcount=5, agsize=...`);
         writeln(`data blocks changed`);
     }
  }
};

export const pvs: CommandHandler = ({ writeln }) => {
  const store = useStorageStore.getState();
  writeln(`  PV         VG  Fmt  Attr PSize   PFree `);
  Object.values(store.pvs).forEach(pv => {
     writeln(`  ${pv.name.padEnd(10)} ${pv.vg || ''} lvm2 a--  ${pv.sizeMb/1024}g ${pv.vg ? store.vgs[pv.vg].freeMb/1024 + 'g' : pv.sizeMb/1024 + 'g'}`);
  });
};
export const vgs: CommandHandler = ({ writeln }) => {
  const store = useStorageStore.getState();
  writeln(`  VG  #PV #LV #SN Attr   VSize   VFree`);
  Object.values(store.vgs).forEach(vg => {
     writeln(`  ${vg.name.padEnd(3)}   1   1   0 wz--n- ${vg.sizeMb/1024}g ${vg.freeMb/1024}g`);
  });
};
export const lvs: CommandHandler = ({ writeln }) => {
  const store = useStorageStore.getState();
  writeln(`  LV   VG  Attr       LSize   Pool Origin Data%  Meta%  Move Log Cpy%Sync Convert`);
  Object.values(store.lvs).forEach(lv => {
     writeln(`  ${lv.name.padEnd(4)} ${lv.vg} -wi-ao---- ${lv.sizeMb/1024}g `);
  });
};
