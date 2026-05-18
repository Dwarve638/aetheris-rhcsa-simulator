import { CommandHandler } from './types';
import { useNetworkStore } from '../network/useNetworkStore';

export const ip: CommandHandler = ({ args, writeln }) => {
  const net = useNetworkStore.getState();

  if (args.length === 0) {
    writeln(`Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }`);
    return;
  }

  const obj = args[0];

  if (obj === 'a' || obj === 'addr' || obj === 'address') {
     let i = 1;
     Object.values(net.interfaces).forEach(iface => {
        const stateStr = iface.state === 'UP' ? 'UP' : 'DOWN';
        const flags = iface.state === 'UP' ? 'UP,BROADCAST,RUNNING,MULTICAST' : 'BROADCAST,MULTICAST';
        writeln(`${i}: ${iface.name}: <${flags}> mtu ${iface.mtu} qdisc fq_codel state ${stateStr} group default qlen 1000`);
        writeln(`    link/ether ${iface.mac} brd ff:ff:ff:ff:ff:ff`);
        if (iface.ipv4) {
           writeln(`    inet ${iface.ipv4} brd ${iface.ipv4.replace(/\.\d+\/\d+$/, '.255')} scope global noprefixroute ${iface.name}`);
           writeln(`       valid_lft forever preferred_lft forever`);
        }
        i++;
     });
     return;
  }

  if (obj === 'link') {
     if (args[1] === 'set') {
        const dev = args[2];
        const state = args[3]; 
        if (net.interfaces[dev]) {
           net.setInterfaceState(dev, state.toUpperCase() as 'UP' | 'DOWN');
        } else {
           writeln(`Cannot find device "${dev}"`);
        }
        return;
     }

     let i = 1;
     Object.values(net.interfaces).forEach(iface => {
        const stateStr = iface.state === 'UP' ? 'UP' : 'DOWN';
        const flags = iface.state === 'UP' ? 'UP,BROADCAST,RUNNING,MULTICAST' : 'BROADCAST,MULTICAST';
        writeln(`${i}: ${iface.name}: <${flags}> mtu ${iface.mtu} qdisc fq_codel state ${stateStr} mode DEFAULT group default qlen 1000`);
        writeln(`    link/ether ${iface.mac} brd ff:ff:ff:ff:ff:ff`);
        i++;
     });
     return;
  }

  if (obj === 'route' || obj === 'r') {
     net.routes.forEach(r => {
        if (r.destination === 'default') {
           writeln(`default via ${r.gateway} dev ${r.interface} proto static metric 100`);
        } else {
           writeln(`${r.destination} dev ${r.interface} proto kernel scope link src ${net.interfaces[r.interface]?.ipv4?.split('/')[0]} metric 100`);
        }
     });
     return;
  }

  writeln(`Object "${obj}" is unknown, try "ip help".`);
};
