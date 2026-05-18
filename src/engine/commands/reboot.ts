import { CommandHandler } from './types';
import { useServiceStore } from '../system/useServiceStore';

export const reboot: CommandHandler = ({ writeln, user }) => {
  if (user !== 'root') {
    writeln("Failed to set wall message, ignoring: Interactive authentication required.");
    writeln("Failed to reboot system via logind: Interactive authentication required.");
    writeln("Failed to talk to init daemon.");
    return;
  }

  writeln("Rebooting...");
  useServiceStore.getState().reboot();
  writeln("System rebooted.");
};
