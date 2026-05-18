import { create } from 'zustand';

export interface Disk {
  name: string; 
  sizeMb: number; 
}

export interface Partition {
  name: string; 
  disk: string; 
  sizeMb: number;
}

export interface FileSystem {
  device: string; 
  type: 'xfs' | 'ext4';
  uuid: string;
  sizeMb: number;
}

export interface Mount {
  device: string;
  mountPoint: string;
  type: string;
}

export interface PhysicalVolume {
  name: string; 
  sizeMb: number;
  vg?: string;
}

export interface VolumeGroup {
  name: string; 
  sizeMb: number;
  freeMb: number;
}

export interface LogicalVolume {
  name: string; 
  vg: string; 
  path: string; 
  sizeMb: number;
}

export interface FstabEntry {
  device: string; 
  mountPoint: string;
  type: string;
  options: string;
}

interface StorageState {
  disks: Record<string, Disk>;
  partitions: Record<string, Partition>;
  filesystems: Record<string, FileSystem>;
  mounts: Mount[];
  pvs: Record<string, PhysicalVolume>;
  vgs: Record<string, VolumeGroup>;
  lvs: Record<string, LogicalVolume>;
  fstab: FstabEntry[];
  
  createPartition: (name: string, disk: string, sizeMb: number) => void;
  createFilesystem: (device: string, type: 'xfs' | 'ext4', sizeMb: number) => void;
  mount: (device: string, mountPoint: string, type: string) => void;
  umount: (mountPoint: string) => void;
  createPV: (name: string) => void;
  createVG: (name: string, pvs: string[]) => void;
  createLV: (name: string, vg: string, sizeMb: number) => void;
  extendLV: (path: string, addMb: number) => void;
  setFstab: (entries: FstabEntry[]) => void;
  resetStorage: (initialState?: any) => void;
}

const defaultDisks: Record<string, Disk> = {
  'vda': { name: 'vda', sizeMb: 20480 },
  'vdb': { name: 'vdb', sizeMb: 10240 },
  'vdc': { name: 'vdc', sizeMb: 10240 },
};

const defaultPartitions: Record<string, Partition> = {
  'vda1': { name: 'vda1', disk: 'vda', sizeMb: 20480 }
};

const defaultFilesystems: Record<string, FileSystem> = {
  '/dev/vda1': { device: '/dev/vda1', type: 'xfs', uuid: '1111-2222-3333-4444', sizeMb: 20480 }
};

const defaultMounts: Mount[] = [
  { device: '/dev/vda1', mountPoint: '/', type: 'xfs' }
];

export const useStorageStore = create<StorageState>((set) => ({
  disks: defaultDisks,
  partitions: defaultPartitions,
  filesystems: defaultFilesystems,
  mounts: defaultMounts,
  pvs: {},
  vgs: {},
  lvs: {},
  fstab: [],
  
  createPartition: (name, disk, sizeMb) => set((s) => ({
     partitions: { ...s.partitions, [name]: { name, disk, sizeMb } }
  })),

  createFilesystem: (device, type, sizeMb) => set((s) => {
     const uuid = Math.random().toString(36).substring(2, 10) + '-' + Math.random().toString(36).substring(2, 6);
     return { filesystems: { ...s.filesystems, [device]: { device, type, uuid, sizeMb } } };
  }),

  mount: (device, mountPoint, type) => set((s) => ({
     mounts: [...s.mounts.filter(m => m.mountPoint !== mountPoint), { device, mountPoint, type }]
  })),

  umount: (mountPoint) => set((s) => ({
     mounts: s.mounts.filter(m => m.mountPoint !== mountPoint)
  })),

  createPV: (name) => set((s) => {
     let size = 0;
     const devName = name.replace('/dev/', '');
     if (s.partitions[devName]) size = s.partitions[devName].sizeMb;
     else if (s.disks[devName]) size = s.disks[devName].sizeMb;
     return { pvs: { ...s.pvs, [name]: { name, sizeMb: size } } };
  }),

  createVG: (name, pvsList) => set((s) => {
     let totalSize = 0;
     const newPvs = { ...s.pvs };
     pvsList.forEach(pv => {
        if (newPvs[pv]) {
           newPvs[pv] = { ...newPvs[pv], vg: name };
           totalSize += newPvs[pv].sizeMb;
        }
     });
     return { pvs: newPvs, vgs: { ...s.vgs, [name]: { name, sizeMb: totalSize, freeMb: totalSize } } };
  }),

  createLV: (name, vg, sizeMb) => set((s) => {
     const targetVg = s.vgs[vg];
     if (!targetVg || targetVg.freeMb < sizeMb) return s;
     const path = `/dev/mapper/${vg}-${name}`;
     return {
        vgs: { ...s.vgs, [vg]: { ...targetVg, freeMb: targetVg.freeMb - sizeMb } },
        lvs: { ...s.lvs, [path]: { name, vg, path, sizeMb } }
     };
  }),

  extendLV: (path, addMb) => set((s) => {
     const lv = s.lvs[path];
     if (!lv) return s;
     const vg = s.vgs[lv.vg];
     if (!vg || vg.freeMb < addMb) return s;
     return {
        vgs: { ...s.vgs, [lv.vg]: { ...vg, freeMb: vg.freeMb - addMb } },
        lvs: { ...s.lvs, [path]: { ...lv, sizeMb: lv.sizeMb + addMb } }
     };
  }),

  setFstab: (entries) => set({ fstab: entries }),

  resetStorage: (initialState) => set({
     disks: initialState?.disks || defaultDisks,
     partitions: initialState?.partitions || defaultPartitions,
     filesystems: initialState?.filesystems || defaultFilesystems,
     mounts: initialState?.mounts || defaultMounts,
     pvs: initialState?.pvs || {},
     vgs: initialState?.vgs || {},
     lvs: initialState?.lvs || {},
     fstab: initialState?.fstab || []
  })
}));
