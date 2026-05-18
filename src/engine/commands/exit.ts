import { CommandHandler } from './types';
import { simulateExit } from '../system/hostManager';

export const exit: CommandHandler = (ctx) => {
  // If we are root, su'd from another user, we'd normally just drop back to that user.
  // We can track that in a similar stack or just let exit always drop SSH sessions for now.
  // Let's integrate it with simulateExit.
  
  const success = simulateExit();
  if (success) {
    ctx.writeln('logout');
    ctx.writeln('Connection closed.');
  } else {
    // Standard terminal exit just logs out
    ctx.writeln('logout');
  }
};
