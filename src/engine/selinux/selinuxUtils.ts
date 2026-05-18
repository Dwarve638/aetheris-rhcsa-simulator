import { useSELinuxStore } from './useSELinuxStore';

export function getMatchContext(path: string): string {
  const { persistentFcontexts } = useSELinuxStore.getState();

  let bestMatch = 'unconfined_u:object_r:default_t:s0';
  let bestMatchLen = 0;

  for (const f of persistentFcontexts) {
    const GLOB_SUFFIX = '(/.*)?';
    let regexStr: string;
    if (f.regex.endsWith(GLOB_SUFFIX)) {
      const prefix = f.regex.slice(0, -GLOB_SUFFIX.length);
      regexStr = prefix.replace(/\./g, '\\.').replace(/\*/g, '.*') + '(?:/.*)?';
    } else {
      regexStr = f.regex.replace(/\./g, '\\.').replace(/\*/g, '.*');
    }
    try {
       const regex = new RegExp(`^${regexStr}$`);
       if (regex.test(path) && f.regex.length > bestMatchLen) {
          bestMatch = f.context;
          bestMatchLen = f.regex.length;
       }
    } catch(e) {}
  }
  return bestMatch;
}
