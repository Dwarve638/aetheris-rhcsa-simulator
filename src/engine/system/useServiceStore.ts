import { create } from 'zustand';

export type ServiceStatus = 'active' | 'inactive' | 'failed';
export type ServiceEnablement = 'enabled' | 'disabled';

export interface LinuxService {
  name: string; 
  status: ServiceStatus;
  enablement: ServiceEnablement;
  description: string;
  logs: string[];
  pid?: number;
  configPath?: string; 
  selinuxCheckPath?: string;
  selinuxRequiredType?: string;
}

interface ServiceState {
  services: Record<string, LinuxService>;
  setServiceState: (name: string, status?: ServiceStatus, enablement?: ServiceEnablement) => void;
  appendLog: (name: string, log: string) => void;
  reboot: () => void;
  resetServices: (services?: LinuxService[] | null) => void;
}

const defaultServices: Record<string, LinuxService> = {
  'sshd.service': {
    name: 'sshd.service',
    status: 'active',
    enablement: 'enabled',
    description: 'OpenSSH server daemon',
    logs: ['Starting OpenSSH server daemon...', 'Server listening on 0.0.0.0 port 22.'],
    pid: 1024,
  },
  'httpd.service': {
    name: 'httpd.service',
    status: 'inactive',
    enablement: 'disabled',
    description: 'The Apache HTTP Server',
    logs: [],
    configPath: '/etc/httpd/conf/httpd.conf', 
  }
};

export const useServiceStore = create<ServiceState>((set) => ({
  services: defaultServices,
  setServiceState: (name, status, enablement) => set((state) => {
    const s = state.services[name];
    if (!s) return state;
    return {
      services: {
        ...state.services,
        [name]: { ...s, status: status || s.status, enablement: enablement || s.enablement }
      }
    };
  }),
  appendLog: (name, log) => set((state) => {
    const s = state.services[name];
    if (!s) return state;
    return {
      services: {
        ...state.services,
        [name]: { ...s, logs: [...s.logs, log] }
      }
    };
  }),
  reboot: () => set((state) => {
    const newServices = { ...state.services };
    Object.keys(newServices).forEach(key => {
      const s = newServices[key];
      if (s.enablement === 'enabled') {
        newServices[key] = { ...s, status: 'active', pid: Math.floor(Math.random() * 5000) + 1000 };
      } else {
        newServices[key] = { ...s, status: 'inactive', pid: undefined };
      }
    });
    return { services: newServices };
  }),
  resetServices: (services) => {
     if (!services || services.length === 0) {
        set({ services: defaultServices });
        return;
     }
     const newMap: Record<string, LinuxService> = {};
     services.forEach((s: any) => newMap[s.name] = s);
     set({ services: newMap });
  }
}));
