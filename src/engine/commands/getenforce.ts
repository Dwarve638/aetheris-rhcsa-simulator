import { CommandHandler } from './types';
import { useSELinuxStore } from '../selinux/useSELinuxStore';

export const getenforce: CommandHandler = ({ writeln }) => {
  writeln(useSELinuxStore.getState().mode);
};
