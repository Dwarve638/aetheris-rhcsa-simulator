import { CommandHandler } from './types';
import { useServiceStore } from '../system/useServiceStore';

export const journalctl: CommandHandler = ({ args, flags, cwd, fs, writeln, user }) => {
  let outputFile = "";
  let append = false;
  const filteredArgs = [];
  
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '>>') {
      append = true;
      outputFile = args[i + 1];
      break;
    } else if (args[i] === '>') {
      append = false;
      outputFile = args[i + 1];
      break;
    } else {
      filteredArgs.push(args[i]);
    }
  }

  let outputContent = "";
  const outputWrite = (line: string) => {
    if (outputFile) {
      outputContent += line + "\n";
    } else {
      writeln(line);
    }
  };
  if (user !== 'root') {
    outputWrite(`Hint: You are currently not seeing messages from other users and the system.`);
    outputWrite(`      Users in groups 'adm', 'systemd-journal' can see all messages.`);
    outputWrite(`      Pass -q to turn off this notice.`);
    outputWrite(`No journal files were found.`);
  } else {
    const sys = useServiceStore.getState();

    if (flags['u']) {
       const serviceNameArg = typeof flags['u'] === 'string' ? flags['u'] : filteredArgs[0];
       if (!serviceNameArg) {
         outputWrite(`journalctl: option requires an argument -- 'u'`);
       } else {
         const serviceName = serviceNameArg.endsWith('.service') ? serviceNameArg : serviceNameArg + '.service';
         const service = sys.services[serviceName];
         if (!service) {
           outputWrite(`-- Logs begin at Mon 2026-05-18 00:00:00 UTC, end at Mon 2026-05-18 23:59:59 UTC. --`);
         } else {
           outputWrite(`-- Logs begin at Mon 2026-05-18 00:00:00 UTC, end at Mon 2026-05-18 23:59:59 UTC. --`);
           service.logs.forEach(l => {
              outputWrite(`server ${serviceName.replace('.service','')}[${service.pid || 1234}]: ${l}`);
           });
         }
       }
    } else {
      outputWrite(`-- Logs begin at Mon 2026-05-18 00:00:00 UTC, end at Mon 2026-05-18 23:59:59 UTC. --`);
      Object.values(sys.services).forEach(service => {
         service.logs.forEach(l => {
            outputWrite(`server ${service.name.replace('.service','')}[${service.pid || 1234}]: ${l}`);
         });
      });
    }
  }

  if (outputFile) {
    const { resolvePath } = require('../fs/pathUtils');
    const targetPath = resolvePath(cwd, outputFile);
    const existing = fs.nodes[targetPath];
    if (existing) {
      const prev = append ? (existing.content ?? '') : '';
      fs.addNode(targetPath, { ...existing, content: prev + outputContent });
    } else {
      fs.addNode(targetPath, {
        name: outputFile.split('/').pop() ?? outputFile,
        type: 'file',
        owner: cwd.includes('root') ? 'root' : 'student',
        group: cwd.includes('root') ? 'root' : 'student',
        permissions: '-rw-r--r--',
        content: outputContent,
      });
    }
  }
};
