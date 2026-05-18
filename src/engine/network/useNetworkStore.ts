import { create } from 'zustand';

export interface NetworkInterface {
  name: string;
  state: 'UP' | 'DOWN';
  mac: string;
  ipv4: string | null;
  mtu: number;
}

export interface NetworkRoute {
  destination: string; 
  gateway: string | null;
  interface: string;
}

export interface NmcliConnection {
  name: string;
  uuid: string;
  type: string;
  device: string;
  autoconnect: boolean;
  ipv4Method: 'auto' | 'manual';
  ipv4Addresses: string[];
  ipv4Gateway: string | null;
  ipv4Dns: string[];
  active: boolean;
}

interface NetworkState {
  hostname: string;
  interfaces: Record<string, NetworkInterface>;
  routes: NetworkRoute[];
  dns: string[];
  connections: Record<string, NmcliConnection>;
  
  setHostname: (hostname: string) => void;
  setInterfaceState: (iface: string, state: 'UP' | 'DOWN') => void;
  applyConnection: (connName: string) => void;
  deactivateConnection: (connName: string) => void;
  updateConnection: (connName: string, updates: Partial<NmcliConnection>) => void;
  resetNetwork: (initialState?: any) => void;
}

const defaultInterfaces: Record<string, NetworkInterface> = {
  'lo': { name: 'lo', state: 'UP', mac: '00:00:00:00:00:00', ipv4: '127.0.0.1/8', mtu: 65536 },
  'enp1s0': { name: 'enp1s0', state: 'UP', mac: '52:54:00:12:34:56', ipv4: '192.168.122.100/24', mtu: 1500 }
};

const defaultConnections: Record<string, NmcliConnection> = {
  'Wired connection 1': {
    name: 'Wired connection 1',
    uuid: '1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d',
    type: '802-3-ethernet',
    device: 'enp1s0',
    autoconnect: true,
    ipv4Method: 'manual',
    ipv4Addresses: ['192.168.122.100/24'],
    ipv4Gateway: '192.168.122.1',
    ipv4Dns: ['8.8.8.8'],
    active: true
  }
};

const defaultRoutes: NetworkRoute[] = [
  { destination: 'default', gateway: '192.168.122.1', interface: 'enp1s0' },
  { destination: '192.168.122.0/24', gateway: null, interface: 'enp1s0' }
];

export const useNetworkStore = create<NetworkState>((set) => ({
  hostname: 'server1.example.com',
  interfaces: defaultInterfaces,
  routes: defaultRoutes,
  dns: ['8.8.8.8'],
  connections: defaultConnections,

  setHostname: (hostname) => set({ hostname }),
  
  setInterfaceState: (iface, state) => set((s) => {
     const i = s.interfaces[iface];
     if (!i) return s;
     return { interfaces: { ...s.interfaces, [iface]: { ...i, state } } };
  }),

  applyConnection: (connName) => set((s) => {
    const conn = s.connections[connName];
    if (!conn) return s;
    const ifaceName = conn.device;
    const iface = s.interfaces[ifaceName];
    if (!iface) return s;
    
    const newConns = { ...s.connections };
    Object.keys(newConns).forEach(k => {
      if (newConns[k].device === ifaceName) newConns[k].active = false;
    });
    newConns[connName] = { ...conn, active: true };

    const newIface = { 
      ...iface, 
      state: 'UP' as const, 
      ipv4: conn.ipv4Addresses[0] || null 
    };

    const newRoutes = s.routes.filter(r => r.interface !== ifaceName);
    if (conn.ipv4Addresses[0]) {
       const parts = conn.ipv4Addresses[0].split('.');
       const base = parts[0] + '.' + parts[1] + '.' + parts[2] + '.0/24';
       newRoutes.push({ destination: base, gateway: null, interface: ifaceName });
    }
    if (conn.ipv4Gateway) {
       newRoutes.push({ destination: 'default', gateway: conn.ipv4Gateway, interface: ifaceName });
    }

    return { 
      connections: newConns, 
      interfaces: { ...s.interfaces, [ifaceName]: newIface },
      routes: newRoutes,
      dns: conn.ipv4Dns.length > 0 ? conn.ipv4Dns : s.dns
    };
  }),

  deactivateConnection: (connName) => set((s) => {
    const conn = s.connections[connName];
    if (!conn) return s;
    const ifaceName = conn.device;
    const iface = s.interfaces[ifaceName];
    
    const newConns = { ...s.connections };
    newConns[connName] = { ...conn, active: false };

    const newIface = iface ? { ...iface, state: 'DOWN' as const, ipv4: null } : iface;
    const newRoutes = s.routes.filter(r => r.interface !== ifaceName);

    return {
      connections: newConns,
      interfaces: newIface ? { ...s.interfaces, [ifaceName]: newIface } : s.interfaces,
      routes: newRoutes
    };
  }),

  updateConnection: (connName, updates) => set((s) => {
    const conn = s.connections[connName];
    if (!conn) return s;
    return {
      connections: { ...s.connections, [connName]: { ...conn, ...updates } }
    };
  }),

  resetNetwork: (initialState) => {
     if (!initialState) {
       set({
         hostname: 'server1.example.com',
         interfaces: defaultInterfaces,
         routes: defaultRoutes,
         dns: ['8.8.8.8'],
         connections: defaultConnections
       });
       return;
     }
     set({
       hostname: initialState.hostname || 'server1.example.com',
       interfaces: initialState.interfaces || defaultInterfaces,
       routes: initialState.routes || defaultRoutes,
       dns: initialState.dns || ['8.8.8.8'],
       connections: initialState.connections || defaultConnections
     });
  }
}));
