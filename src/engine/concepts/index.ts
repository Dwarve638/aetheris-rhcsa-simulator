export interface Concept {
  question: string;
  answer: string;
  analogy?: string;
}

export function evaluateCommandConcepts(command: string, args: string[], flags: any, error?: string): Concept[] {
  const concepts: Concept[] = [];

  // MISTAKE-DRIVEN EDUCATION
  if (error) {
    if (error.includes('Permission denied')) {
      concepts.push({
        question: "Why did you get 'Permission denied'?",
        answer: "Linux evaluates access via Ownership and Permissions (DAC) first, then SELinux (MAC). If you lack read/write/execute rights on the target, the kernel blocks the operation. You may need to switch users using 'su -' or check the file's ownership with 'ls -l'.",
        analogy: "JARVIS blocked execution because the current operator lacks the required security clearance for this subsystem."
      });
    } else if (error.includes('No such file or directory')) {
      concepts.push({
        question: "Why 'No such file or directory'?",
        answer: "The path you provided does not exist. Remember the difference between relative paths (e.g., 'dir/file', which start from your current directory) and absolute paths (e.g., '/dir/file', which start from the filesystem root)."
      });
    } else if (error.includes('command not found')) {
      concepts.push({
        question: "Why 'command not found'?",
        answer: "The bash shell searches your $PATH environment variable for an executable matching what you typed. If it's not found, either the package isn't installed, it's not in your PATH, or you have a typo.",
        analogy: "JARVIS could not locate that subsystem in the suit’s operational registry."
      });
    } else {
      concepts.push({
        question: "Execution Failure",
        answer: "The command was rejected by the system.",
        analogy: "JARVIS detected malformed command structure. The subsystem cannot interpret the requested operation."
      });
    }
  }

  // COMMAND-DRIVEN REINFORCEMENT
  switch (command) {
    case 'groupadd':
      concepts.push({
        question: "What is the purpose of groups in Linux?",
        answer: "Groups allow administrators to grant access to multiple users simultaneously. Instead of adding permissions to 50 individual users, you add 50 users to one group, and give the group permission to the directory."
      });
      break;

    case 'useradd':
      if (flags['G']) {
        concepts.push({
          question: "Primary vs Supplementary Groups?",
          answer: "A user has one Primary Group (usually their namesake, e.g., 'bob'). Supplementary groups (added with -G) grant the user access to shared resources owned by those groups."
        });
      }
      break;

    case 'chmod':
      if (args[0] && args[0].length === 4) {
        concepts.push({
          question: "What is the 4-digit octal permission?",
          answer: "The first digit sets special permissions: 4 is SUID (execute as owner), 2 is SGID (inherit group ownership / execute as group), 1 is Sticky Bit (only owner can delete). The remaining three digits are standard User, Group, Other permissions.",
          analogy: "SGID acts like a collaborative engineering bay where all team members inherit access to new projects. The Sticky Bit is a shared workspace protection protocol — you can view the data, but you cannot delete someone else's work."
        });
      } else {
        concepts.push({
          question: "How do rwx permissions work?",
          answer: "Read (4) allows viewing file contents or listing directory contents. Write (2) allows modifying files or adding/removing files in a directory. Execute (1) allows running scripts or 'cd'ing into a directory.",
          analogy: "Permissions are the foundational access control system. Think of them as varying levels of security clearance required to view, modify, or execute a restricted protocol."
        });
      }
      break;

    case 'echo':
      if (args.includes('>') || args.includes('>>')) {
        concepts.push({
          question: "Output Redirection: `>` vs `>>`?",
          answer: "`>` truncates (overwrites) the target file completely with the new output. `>>` appends the output to the bottom of the existing file. Using `>` accidentally is a common way to destroy configuration files!",
          analogy: "Using `>` is like overriding an entire suit configuration matrix. Using `>>` is safely appending a new flight module to the existing stack."
        });
      }
      break;

    case 'ln':
      concepts.push({
        question: "Symbolic vs Hard Links?",
        answer: "A symbolic link (-s) points to a file's path, like a Windows shortcut; if the original file is deleted, the symlink breaks. A hard link points directly to the file's inode on the disk; the data isn't deleted until ALL hard links are removed. Hard links cannot span across different filesystems."
      });
      break;

    case 'systemctl':
      if (args.includes('enable')) {
        concepts.push({
          question: "What does `systemctl enable` do?",
          answer: "It creates symlinks in the systemd target directories, telling Linux to automatically start the service during the boot process. It does NOT start the service right now unless you also pass the `--now` flag.",
          analogy: "Starting a service is like temporarily powering on a subsystem in the Iron Man suit. Enabling it means the subsystem automatically boots every time the suit powers on."
        });
      }
      if (args.includes('start') || args.includes('restart')) {
        concepts.push({
          question: "How do you verify a service started correctly?",
          answer: "Always run `systemctl status <service>` after starting it to check the Active state. If it failed, use `journalctl -u <service>` to read the error logs.",
          analogy: "Subsystem power cycle initiated to reload operational state."
        });
      }
      break;

    case 'journalctl':
      concepts.push({
        question: "Why use `journalctl` instead of `/var/log/messages`?",
        answer: "`journalctl` queries the binary systemd journal, which aggregates logs from the kernel, initrd, services, and syslog. It allows powerful filtering, such as `-u` for a specific service or `-p err` for specific priority levels.",
        analogy: "Accessing black box flight telemetry for incident reconstruction."
      });
      break;

    case 'firewall-cmd':
      if (flags['permanent']) {
        concepts.push({
          question: "Runtime vs Permanent rules?",
          answer: "Adding a rule with `--permanent` writes it to disk, so it survives a reboot. However, it is NOT applied to the active runtime until you run `firewall-cmd --reload`. Adding a rule WITHOUT `--permanent` applies it immediately, but it will vanish on the next reload or reboot.",
          analogy: "firewalld behaves like Stark Tower perimeter defense rules. Ports are access gates controlled by security policy. The permanent flag writes it to the mainframe; reloading actually executes the physical lockdown."
        });
      }
      break;

    case 'lvextend':
      concepts.push({
        question: "LVM Storage Layers?",
        answer: "Physical block devices (disks/partitions) are initialized as Physical Volumes (PV). PVs are pooled together into a Volume Group (VG). Logical Volumes (LV) are carved out of the VG, acting as virtual partitions that can be resized dynamically.",
        analogy: "Logical Volumes work like modular energy allocations in Stark systems — storage can expand dynamically without rebuilding the entire machine."
      });
      if (flags['r'] || flags['resizefs']) {
        concepts.push({
          question: "Why use the `-r` flag?",
          answer: "Extending the Logical Volume only makes the block device larger. The filesystem (XFS/ext4) sitting on top of it doesn't know about the new space. `-r` automatically runs the appropriate filesystem resize tool (like xfs_growfs)."
        });
      }
      break;

    case 'semanage':
      concepts.push({
        question: "SELinux Policy Management?",
        answer: "`semanage fcontext` writes context rules to the SELinux policy database. This ensures that if the filesystem is ever relabeled, or if someone runs `restorecon`, the files will receive the correct context. Using `chcon` is temporary and should generally be avoided for permanent changes.",
        analogy: "Think of SELinux like JARVIS enforcing Stark Tower security protocols. Even if someone has a keycard (Linux permissions), JARVIS can still deny access if the action violates policy."
      });
      break;
      
    case 'tar':
      concepts.push({
        question: "Tar Flags Explained?",
        answer: "`-c` (Create archive), `-x` (Extract archive), `-z` (Compress with gzip), `-v` (Verbose output), `-f` (File to write to/read from). A common pattern is `tar -czvf backup.tar.gz /folder`.",
        analogy: "tar packages engineering archives into a single manageable payload. gzip provides the compression algorithms required for efficient transport or long-term storage."
      });
      break;
      
    case 'grep':
      concepts.push({
        question: "Grep Workflow",
        answer: "`grep` (Global Regular Expression Print) is the standard tool for finding text. When auditing or troubleshooting, you often pipe output into grep (e.g. `dmesg | grep error`) or read directly from logs (`grep FAILED /var/log/secure`).",
        analogy: "JARVIS is filtering telemetry logs for relevant signal patterns."
      });
      break;
    case 'chown':
      concepts.push({
        question: "Ownership vs Permissions?",
        answer: "Permissions dictate WHAT can be done (rwx). Ownership dictates WHO the permissions apply to (User, Group, or Other). The `chown` command allows you to transfer ownership of a file to another user or group (e.g. `chown root:wheel file`).",
        analogy: "chown executes an ownership transfer, effectively reassigning administrative control of a resource to a new principal."
      });
      break;

    case 'nmcli':
      concepts.push({
        question: "NetworkManager Workflows",
        answer: "In RHEL, `nmcli` manages network connections. A 'Device' is the physical or virtual hardware (e.g., enp1s0). A 'Connection' is the configuration profile applied to that device. You can have multiple connections for a single device, but only one active at a time.",
        analogy: "nmcli is the central network control interface. It governs how the local system binds its physical communication arrays to external networks."
      });
      break;

    case 'ssh':
      concepts.push({
        question: "Secure Shell (SSH) Operations",
        answer: "SSH creates an encrypted tunnel between hosts. By default, it uses port 22. In a real exam environment, you will constantly use SSH to pivot between different machines (e.g., `ssh server2`) to complete objectives on specific hosts.",
        analogy: "Establishing an SSH tunnel creates a remote secure uplink connection, allowing you to manipulate a foreign system's operations as if you were physically at its console."
      });
      break;

    case 'su':
      concepts.push({
        question: "Login vs Non-Login Shells?",
        answer: "Running `su` switches the user but keeps your current environment variables and working directory. Running `su -` creates a full login shell, executing the target user's profile scripts and dropping you into their home directory. Always use `su -` for administrative tasks.",
        analogy: "Identity context fully synchronized. Administrative control transferred."
      });
      break;

    case 'mkfs':
      concepts.push({
        question: "Formatting Filesystems",
        answer: "Before a block device (like an LV or partition) can store files, it must be formatted with a filesystem structure like XFS or EXT4. `mkfs.xfs` builds the journaling filesystem required for RHEL defaults.",
        analogy: "mkfs establishes the foundational data architecture. Think of it as preparing a raw physical warehouse with structured shelving before any inventory can be deposited."
      });
      break;

    case 'mount':
      concepts.push({
        question: "Mounting vs /etc/fstab",
        answer: "Running `mount /dev/sda1 /mnt` attaches the filesystem to the directory tree temporarily. When the system reboots, it disappears. To make a mount persistent across reboots, you must add an entry to `/etc/fstab`.",
        analogy: "Mounting dynamically attaches a new data module to the active file tree. Modifying fstab ensures the system natively loads that module every time it powers up."
      });
      break;

    case 'fdisk':
    case 'parted':
      concepts.push({
        question: "Partitioning Disks",
        answer: "Raw disks must be divided into partitions before use. In an RHCSA context, you often create a Linux LVM partition (type 8e) so it can be pooled into a Volume Group.",
        analogy: "Partitioning is like establishing structural boundaries on a raw hardware chassis before installing the internal systems."
      });
      break;

    case 'mkdir':
      if (flags['p']) {
        concepts.push({
          question: "Why use `mkdir -p`?",
          answer: "The `-p` (parents) flag creates nested directories without throwing errors if intermediate directories are missing or if the target already exists. E.g., `mkdir -p /a/b/c` creates `a`, `b`, and `c` seamlessly.",
          analogy: "Automatically constructing the required structural framework before deployment."
        });
      }
      break;

  }

  // FALLBACK SO PANEL IS NEVER BLANK
  if (concepts.length === 0) {
    if (command && command.trim() !== '') {
      concepts.push({
        question: `Operation: ${command}`,
        answer: "The Linux subsystem successfully processed the operational instruction and modified the environment state accordingly.",
        analogy: "JARVIS operational interface acknowledges execution. Telemetry nominal."
      });
    }
  }

  // Ensure we don't overwhelm the user
  return concepts.slice(0, 3);
}
