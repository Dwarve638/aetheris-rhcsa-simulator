import { CommandHandler } from './types';
import { useNetworkStore } from '../network/useNetworkStore';
import type { NmcliConnection } from '../network/useNetworkStore';

export const nmcli: CommandHandler = ({ args, writeln, user }) => {
  const net = useNetworkStore.getState();

  if (args.length === 0) {
    Object.values(net.interfaces).forEach(i => {
      writeln(`${i.name}: ${i.state === 'UP' ? 'connected' : 'disconnected'}`);
      if (i.ipv4 && i.state === 'UP') writeln(`        inet4 ${i.ipv4}`);
      writeln(``);
    });
    return;
  }

  const obj = args[0];

  if (obj === 'con' || obj === 'connection') {
    if (args.length === 1 || args[1] === 'show') {
       writeln(`NAME                UUID                                  TYPE      DEVICE`);
       Object.values(net.connections).forEach(c => {
          const color = c.active ? '\x1b[32m' : '';
          const reset = '\x1b[0m';
          writeln(`${color}${c.name.padEnd(19)} ${c.uuid.padEnd(37)} ${c.type.padEnd(9)} ${c.active ? c.device : '--'}${reset}`);
       });
       return;
    }

    if (args[1] === 'up') {
       if (user !== 'root') { writeln("Error: Connection activation failed: Not authorized to control networking."); return; }
       const connName = args[2];
       if (!net.connections[connName]) { writeln(`Error: unknown connection '${connName}'.`); return; }
       net.applyConnection(connName);
       writeln(`Connection successfully activated (D-Bus active path: /org/freedesktop/NetworkManager/ActiveConnection/2)`);
       return;
    }

    if (args[1] === 'down') {
       if (user !== 'root') { writeln("Error: Connection deactivation failed: Not authorized to control networking."); return; }
       const connName = args[2];
       if (!net.connections[connName]) { writeln(`Error: unknown connection '${connName}'.`); return; }
       net.deactivateConnection(connName);
       writeln(`Connection '${connName}' successfully deactivated`);
       return;
    }

    if (args[1] === 'mod' || args[1] === 'modify') {
       if (user !== 'root') { writeln("Error: Not authorized to modify connections."); return; }
       const connName = args[2];
       if (!net.connections[connName]) { writeln(`Error: unknown connection '${connName}'.`); return; }
       
       let i = 3;
       const updates: Partial<NmcliConnection> = {};
       while (i < args.length) {
         const prop = args[i];
         const val = args[i+1];
         if (prop === 'ipv4.addresses') updates.ipv4Addresses = [val];
         if (prop === 'ipv4.gateway') updates.ipv4Gateway = val;
         if (prop === 'ipv4.dns') updates.ipv4Dns = [val];
         if (prop === 'ipv4.method') updates.ipv4Method = val as 'auto'|'manual';
         i += 2;
       }
       net.updateConnection(connName, updates);
       writeln(`Connection '${connName}' successfully modified.`);
       return;
    }
  }

  writeln(`Error: argument '${obj}' not understood, try 'nmcli help'.`);
};
