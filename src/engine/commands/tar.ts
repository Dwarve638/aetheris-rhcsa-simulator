import { CommandHandler } from './types';
import { resolvePath, getDescendantsAndSelf } from '../fs/pathUtils';

export const tar: CommandHandler = ({ args, flags, cwd, fs, writeln, user, group }) => {
  if (args.length < 1) {
    writeln("tar: Must specify one of -c, -r, -t, -u, -x");
    return;
  }

  // Simplified simulator behavior: support 'czvf' / 'xzvf' via flags
  const isCreate = flags['c'];
  const isExtract = flags['x'];
  const isVerbose = flags['v'];
  // We ignore z, j, f in strict logic but rely on their presence in args
  
  // Real tar args often combine without dash: "tar czvf archive.tar.gz file1"
  // Our tokenizer handles `-czvf` as flags['c'], flags['z'], etc.
  // But standard args for tokenizer might not parse `czvf` if no dash is used.
  // We'll do a simple regex fallback if args[0] has no dash but matches tar flags.
  let targetArchive = "";
  let sources: string[] = [];

  // Very basic parser for tar
  if (isCreate || isExtract) {
    if (args.length < 2) {
      writeln("tar: Refusing to read archive contents from terminal (missing -f option?)");
      return;
    }
    targetArchive = args[0];
    sources = args.slice(1);
  } else {
    // Check if args[0] contains c or x
    const firstArg = args[0];
    if (firstArg.includes('c')) {
      targetArchive = args[1];
      sources = args.slice(2);
      if (firstArg.includes('v')) flags['v'] = true;
    } else if (firstArg.includes('x')) {
      targetArchive = args[1];
      sources = args.slice(2);
      if (firstArg.includes('v')) flags['v'] = true;
    } else {
      writeln("tar: Must specify one of -c, -r, -t, -u, -x");
      return;
    }
  }

  const archivePath = resolvePath(cwd, targetArchive);

  if (isCreate || args[0].includes('c')) {
    if (sources.length === 0) {
      writeln("tar: Cowardly refusing to create an empty archive");
      return;
    }
    
    // Simulate archiving
    let archivedContent = "SIMULATED_TAR_ARCHIVE\n";
    for (const src of sources) {
      const srcPath = resolvePath(cwd, src);
      if (!fs.nodes[srcPath]) {
        writeln(`tar: ${src}: Cannot stat: No such file or directory`);
        continue;
      }
      
      const descendants = getDescendantsAndSelf(fs.nodes, srcPath);
      for (const d of descendants) {
        if (flags['v']) writeln(d.replace(cwd + '/', ''));
        archivedContent += `${d}\n`;
      }
    }
    
    fs.addNode(archivePath, {
      name: archivePath.split('/').pop() || '',
      type: 'file',
      owner: user,
      group: group,
      permissions: '-rw-r--r--',
      content: archivedContent
    });
  } else if (isExtract || args[0].includes('x')) {
    const node = fs.nodes[archivePath];
    if (!node) {
      writeln(`tar: ${targetArchive}: Cannot open: No such file or directory`);
      writeln("tar: Error is not recoverable: exiting now");
      return;
    }
    
    // Simulate extraction (just touch the files listed in the archive content)
    if (!node.content || !node.content.startsWith("SIMULATED_TAR_ARCHIVE")) {
      writeln(`tar: This does not look like a tar archive`);
      writeln(`tar: Exiting with failure status due to previous errors`);
      return;
    }

    const lines = node.content.split('\n').slice(1);
    for (const line of lines) {
      if (!line.trim()) continue;
      if (flags['v']) writeln(line.replace(cwd + '/', ''));
      // We could recreate the files, but for the simulator, standardizing extracting is hard without content.
      // We will just recreate them as empty files.
      const isDir = !line.includes('.'); // rough heuristic
      fs.addNode(line, {
        name: line.split('/').pop() || '',
        type: isDir ? 'directory' : 'file',
        owner: user,
        group: group,
        permissions: isDir ? 'drwxr-xr-x' : '-rw-r--r--',
        content: isDir ? undefined : "Extracted content"
      });
    }
  }
};
