# Known Limitations

This document describes behavioral differences between RHCSA Simulator and a real RHEL system. All limitations are intentional trade-offs for a browser-only environment.

---

## Commands Not Implemented

The following commands are commonly tested on the RHCSA exam but are not simulated:

| Command | Category | Notes |
|---------|----------|-------|
| `tar`, `gzip`, `gunzip`, `bzip2` | Archiving | Lab-07 is titled "File Archiving" but uses `cp`/`rm` as a proxy |
| `find` | File search | Labs avoid find-based objectives |
| `grep`, `awk`, `sed` | Text processing | |
| `vim`, `nano`, `vi` | Text editing | `echo > file` is used as a proxy for file creation |
| `crontab`, `at` | Scheduling | |
| `firewall-cmd`, `iptables` | Firewall | |
| `yum`, `dnf`, `rpm` | Package management | |
| `ssh`, `scp`, `rsync` | Remote access | |
| `ps`, `kill`, `top`, `jobs` | Process management | |
| `lsof`, `netstat`, `ss` | Socket/process inspection | |
| `nmap`, `traceroute` | Network diagnostics | |
| `setsebool`, `getsebool` | SELinux booleans | |
| `ausearch`, `audit2allow` | SELinux audit | |
| `dracut`, `grub2-mkconfig` | Boot management | |
| `tune2fs`, `xfs_admin` | Filesystem tuning | |

---

## Partial Implementations

| Command | What Works | What Doesn't |
|---------|-----------|--------------|
| `usermod` | `-aG` (append supplementary group) | All other flags (`-u`, `-d`, `-s`, `-l`, `-L`, `-U`, etc.) |
| `ln` | `-s` (symlinks) | Hard links |
| `fdisk` | Creates one partition on a disk | Partition table type selection, multiple partitions, deletion |
| `nmcli` | `con show/up/down/mod` with ipv4 properties | `device` subcommand, IPv6, bonding, bridging, VLAN |
| `chage` | `-M` (max days), `-l` (list) | `-m`, `-W`, `-I`, `-E` |
| `semanage` | `fcontext -a/-d/-l` | `port`, `login`, `user`, `module` subcommands |
| `systemctl` | `start/stop/restart/status/enable/disable` | `mask/unmask`, `is-active`, `is-enabled`, `list-units`, `daemon-reload` |
| `mount` | Mount by device + path, `-a` (fstab) | Options (`-o ro`, `-o remount`, NFS, etc.) |

---

## Authentication & Security

- `su` and `su -` do not prompt for a password and always succeed
- `passwd` simulates the prompt UI but does not enforce complexity or actually store a hash
- `sudo` is not implemented; root privileges are checked by comparing `user === 'root'` directly
- SELinux policy enforcement is simplified: only the `selinuxCheckPath` / `selinuxRequiredType` fields defined per-service in lab JSON are checked; full policy evaluation is not performed

---

## Filesystem Behavior

- All nodes are stored as a flat key-value map (`path → FileSystemNode`); real inodes, hard link counts, and inode numbers are not modeled
- File sizes are fixed at 4096 bytes for directories and `content.length` bytes for files; `du` is not implemented
- `/proc`, `/sys`, `/dev`, `/tmp`, `/var`, `/usr`, `/bin` are not populated unless a lab's `initialState` explicitly includes them
- `fstab` persistence is implemented by writing to the `/etc/fstab` virtual file node via `echo`; there is no separate fstab store

---

## Persistence & Session Behavior

- Only completed lab IDs are persisted to `localStorage` across page refreshes
- All terminal history, hint state, and engine state (filesystem, users, services, etc.) reset on page refresh
- There is no multi-user or multi-session support
- Lab state does not auto-save mid-lab; an accidental page close loses in-progress work

---

## Browser Compatibility

The simulator requires a modern browser with:
- ES2020+ support
- `localStorage` access (private/incognito mode may block persistence)
- No Content Security Policy restrictions blocking inline scripts

Tested on: Chrome 124+, Firefox 125+, Edge 124+. Safari is functionally supported but xterm.js font rendering may differ slightly.

---

## Out of Scope (by design)

- Actual kernel calls, system calls, or process execution
- Real network I/O
- Multi-terminal / tmux / screen simulation
- Bash scripting (variables, loops, conditionals, pipes between commands)
- Shell redirects between commands (only `echo > file` and `echo >> file` are implemented)
- Environment variables (`$PATH`, `$HOME`, `$USER`, etc.)
- Command aliases
- Tab completion
