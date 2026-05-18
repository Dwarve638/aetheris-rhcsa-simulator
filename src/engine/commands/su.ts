import { CommandHandler } from './types';
import { useFsStore } from '../fs/useFsStore';
import { useSystemStore } from '../system/useSystemStore';

export const su: CommandHandler = ({ args, writeln }) => {
  let targetUser = 'root';
  let isLoginShell = false;
  
  if (args.length > 0) {
    if (args[0] === '-') {
      isLoginShell = true;
      targetUser = args[1] || 'root';
    } else {
      targetUser = args[0];
    }
  }

  const sys = useSystemStore.getState();
  
  if (!sys.users[targetUser]) {
    writeln(`su: user ${targetUser} does not exist`);
    return;
  }
  
  const newState: any = { user: targetUser, group: sys.users[targetUser].groups[0] };
  if (isLoginShell) {
    newState.cwd = sys.users[targetUser].home;
  }
  
  useFsStore.setState(newState);
};
