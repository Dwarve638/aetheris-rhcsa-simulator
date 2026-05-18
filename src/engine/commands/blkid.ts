import { CommandHandler } from './types';
import { useStorageStore } from '../storage/useStorageStore';

export const blkid: CommandHandler = ({ writeln }) => {
  const store = useStorageStore.getState();
  Object.values(store.filesystems).forEach(f => {
     writeln(`${f.device}: UUID="${f.uuid}" TYPE="${f.type}"`);
  });
};
