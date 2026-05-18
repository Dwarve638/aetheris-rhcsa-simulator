import { CommandHandler } from './types';
import { useNetworkStore } from '../network/useNetworkStore';

export const ping: CommandHandler = ({ args, writeln }) => {
  if (args.length === 0) {
    writeln(`ping: usage error: Destination address required`);
    return;
  }

  const target = args[0];
  const net = useNetworkStore.getState();

  let reachable = false;

  const hasGateway = net.routes.some(r => r.destination === 'default' && r.gateway);
  const isUp = Object.values(net.interfaces).some(i => i.state === 'UP' && i.ipv4);

  if (target === '127.0.0.1' || target === 'localhost') {
    reachable = net.interfaces['lo']?.state === 'UP';
  } else if (target === net.hostname) {
    reachable = true;
  } else if (net.dns.includes(target)) {
    reachable = hasGateway && isUp;
  } else if (/^\d+\.\d+\.\d+\.\d+$/.test(target)) {
    reachable = hasGateway && isUp;
  } else {
    reachable = hasGateway && isUp && net.dns.length > 0;
  }

  if (!reachable) {
     writeln(`ping: ${target}: Name or service not known`);
     writeln(`(or Network is unreachable)`);
     return;
  }

  const ip = /^\d+\.\d+\.\d+\.\d+$/.test(target) ? target : '93.184.216.34'; 
  writeln(`PING ${target} (${ip}) 56(84) bytes of data.`);
  for (let i = 1; i <= 3; i++) {
     writeln(`64 bytes from ${ip}: icmp_seq=${i} ttl=54 time=14.${i} ms`);
  }
  writeln(`\n--- ${target} ping statistics ---`);
  writeln(`3 packets transmitted, 3 received, 0% packet loss, time 2003ms`);
};
