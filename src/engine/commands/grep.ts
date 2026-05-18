import { CommandHandler } from './types';
import { resolvePath } from '../fs/pathUtils';

export const grep: CommandHandler = ({ args, flags, cwd, fs, writeln }) => {
  if (args.length < 1) {
    writeln("Usage: grep [OPTION]... PATTERNS [FILE]...");
    writeln("Try 'grep --help' for more information.");
    return;
  }

  let patternStr = "";
  let files: string[] = [];
  let outputFile = "";
  let append = false;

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
      if (!patternStr) {
        patternStr = args[i];
      } else {
        files.push(args[i]);
      }
    }
  }

  if (!patternStr) {
    writeln("Usage: grep [OPTION]... PATTERNS [FILE]...");
    return;
  }

  if (files.length === 0) {
    // Usually reads from stdin, but we just print an error or hang in standard bash.
    // We'll show an error.
    return;
  }

  let regex: RegExp;
  try {
    regex = new RegExp(patternStr, flags['i'] ? 'i' : '');
  } catch (e) {
    writeln(`grep: invalid regular expression`);
    return;
  }

  let outputContent = "";

  for (const file of files) {
    const path = resolvePath(cwd, file);
    const node = fs.nodes[path];
    
    if (!node) {
      if (!outputFile) writeln(`grep: ${file}: No such file or directory`);
      continue;
    }
    if (node.type === 'directory') {
      if (!outputFile) writeln(`grep: ${file}: Is a directory`);
      continue;
    }

    if (node.content) {
      const lines = node.content.split('\n');
      for (const line of lines) {
        if (regex.test(line)) {
          const outLine = (files.length > 1 && !flags['h']) ? `${file}:${line}` : line;
          if (outputFile) {
            outputContent += outLine + "\n";
          } else {
            writeln(outLine);
          }
        }
      }
    }
  }

  if (outputFile) {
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
