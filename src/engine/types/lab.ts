import { FileSystemNode } from '../fs/useFsStore';
import { LinuxService } from '../system/useServiceStore';

export interface LabObjective {
  id: string;
  description: string;
  validator: string;
  validatorParams: Record<string, unknown>;
}

export interface LabInitialState {
  fs?: Record<string, FileSystemNode>;
  users?: Array<{
    name: string;
    uid: number;
    gid: number;
    groups: string[];
    shadowMax?: number;
  }>;
  groups?: string[];
  services?: LinuxService[];
  network?: {
    hostname?: string;
    interfaces?: Record<string, unknown>;
    routes?: unknown[];
    dns?: string[];
    connections?: Record<string, unknown>;
  };
  selinux?: {
    mode?: 'Enforcing' | 'Permissive' | 'Disabled';
    persistentFcontexts?: Array<{ regex: string; context: string }>;
  };
  storage?: {
    disks?: Record<string, unknown>;
    partitions?: Record<string, unknown>;
    filesystems?: Record<string, unknown>;
    mounts?: unknown[];
    pvs?: Record<string, unknown>;
    vgs?: Record<string, unknown>;
    lvs?: Record<string, unknown>;
    fstab?: unknown[];
  };
}

export interface Lab {
  id: string;
  title: string;
  scenario: string;
  difficulty: string;
  estimatedTime: number;
  category: string;
  hints: string[];
  fullSyntax?: string[];
  conceptQuestions?: Array<{ question: string; answer: string }>;
  objectives: LabObjective[];
  initialState: LabInitialState;
  hosts?: Record<string, LabInitialState>;
}

/** Runtime guard — returns a list of schema violations, empty if valid. */
export function validateLab(data: unknown): string[] {
  const errors: string[] = [];
  if (!data || typeof data !== 'object') {
    return ['lab data is not an object'];
  }
  const lab = data as Record<string, unknown>;

  if (typeof lab.id !== 'string') errors.push('missing or invalid "id"');
  if (typeof lab.title !== 'string') errors.push('missing or invalid "title"');
  if (!Array.isArray(lab.objectives)) errors.push('"objectives" must be an array');
  else {
    (lab.objectives as unknown[]).forEach((o, i) => {
      if (!o || typeof o !== 'object') { errors.push(`objectives[${i}] is not an object`); return; }
      const obj = o as Record<string, unknown>;
      if (typeof obj.id !== 'string') errors.push(`objectives[${i}] missing "id"`);
      if (typeof obj.validator !== 'string') errors.push(`objectives[${i}] missing "validator"`);
    });
  }
  if (lab.initialState !== undefined && typeof lab.initialState !== 'object') {
    errors.push('"initialState" must be an object');
  }

  return errors;
}
