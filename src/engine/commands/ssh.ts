import { CommandHandler } from './types';
import { simulateSSH } from '../system/hostManager';

export const ssh: CommandHandler = (ctx) => {
  if (ctx.args.length === 0) {
    ctx.writeln('usage: ssh user@hostname');
    return;
  }

  const target = ctx.args[0];
  const parts = target.split('@');
  let user = ctx.user;
  let hostname = target;

  if (parts.length === 2) {
    user = parts[0];
    hostname = parts[1];
  }

  // Basic validation for existing users on the remote is complex since we don't have the remote state fully loaded yet.
  // The hostManager will just force the user context to whatever was requested.
  // In a real simulator, we might want to check the remote's /etc/passwd equivalent, 
  // but since we want to keep it lightweight, we'll allow it if the host exists.

  const success = simulateSSH(hostname, user);
  
  if (!success) {
    ctx.writeln(`ssh: Could not resolve hostname ${hostname}: Name or service not known`);
  }
};
