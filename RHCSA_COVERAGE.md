# RHCSA Command Coverage

This document maps simulated commands to their RHCSA exam objectives and notes any behavioral differences from real RHEL behavior.

---

## Coverage Summary

| Category | Commands Simulated | Labs |
|----------|--------------------|------|
| File & Directory Management | `ls`, `pwd`, `cd`, `mkdir`, `touch`, `rm`, `rmdir`, `cp`, `mv`, `ln`, `cat`, `echo` | All |
| Permissions & Ownership | `chmod`, `chown` | lab-02, lab-04, lab-08, lab-13, lab-14, lab-15 |
| User & Group Management | `useradd`, `usermod`, `groupadd`, `groups`, `id`, `passwd`, `chage`, `su` | lab-01, lab-04 |
| System Services | `systemctl`, `journalctl`, `reboot` | lab-03, lab-06, lab-16 |
| Networking | `nmcli`, `ip`, `hostnamectl`, `ping` | lab-09, lab-17 |
| Storage & LVM | `lsblk`, `blkid`, `fdisk`, `mkfs`, `mount`, `umount`, `df`, `pvcreate`, `vgcreate`, `lvcreate`, `lvextend`, `pvs`, `vgs`, `lvs` | lab-11, lab-18 |
| SELinux | `getenforce`, `setenforce`, `chcon`, `restorecon`, `semanage` | lab-10, lab-19 |
| Utility | `clear` | All |

---

## Command Reference

### File System

| Command | Flags Supported | Notes |
|---------|----------------|-------|
| `ls` | `-l`, `-Z` | `-Z` shows SELinux context. No `-a` (hidden files). |
| `pwd` | — | Returns `cwd` from store. |
| `cd` | — | Supports `~`, `..`, absolute and relative paths. |
| `mkdir` | `-p` | Creates parent directories. |
| `touch` | — | Creates empty file; permission-checked against parent directory. |
| `rm` | `-r`, `-f` | `-r` removes directory trees via `getDescendantsAndSelf()`. |
| `rmdir` | — | Requires empty directory; write-permission checked. |
| `cp` | `-r`, `-R` | Copies file or directory tree. Preserves permissions; changes owner to current user. |
| `mv` | — | Works for files and directories; permission-checked on source and destination parents. |
| `ln` | `-s` | Symlinks only. Hard links are not supported. |
| `cat` | — | Reads file content from store. |
| `echo` | `>`, `>>` | Supports output redirection to file nodes. |

### Permissions & Ownership

| Command | Flags Supported | Notes |
|---------|----------------|-------|
| `chmod` | `-R` | Octal and symbolic modes. Supports setuid (`u+s`/4xxx), setgid (`g+s`/2xxx), sticky (`o+t`/1xxx). |
| `chown` | `-R` | Requires root. Supports `owner`, `owner:group`, `:group` syntax. |

### User & Group Management

| Command | Flags Supported | Notes |
|---------|----------------|-------|
| `useradd` | `-G` | Creates user, primary group, home directory. `-G` sets supplementary groups. |
| `usermod` | `-aG` | Only `-aG` (append to supplementary group) is implemented. |
| `groupadd` | — | Requires root. Assigns random GID ≥ 1000. |
| `groups` | — | Shows group membership for a user or the current user. |
| `id` | — | Shows uid/gid/groups. |
| `passwd` | — | Simulates password change prompt. No actual authentication. |
| `chage` | `-M`, `-l` | Sets and lists password aging. `-M` sets maximum password age (shadowMax). |
| `su` | — | Switches user and cwd to home directory. No password prompt. |

### System Services

| Command | Subcommands | Notes |
|---------|-------------|-------|
| `systemctl` | `start`, `stop`, `restart`, `status`, `enable`, `disable` | Auth check for non-root; SELinux AVC simulation on start; config-file dependency check. |
| `journalctl` | `-u <service>` | Requires root. Shows service log buffer. |
| `reboot` | — | Resets service statuses to match enablement (enabled → active, disabled → inactive). |

### Networking

| Command | Subcommands / Flags | Notes |
|---------|---------------------|-------|
| `nmcli` | `con show`, `con up`, `con down`, `con mod` | `con mod` supports `ipv4.addresses`, `ipv4.gateway`, `ipv4.dns`, `ipv4.method`. |
| `ip` | `addr`, `link`, `route`, `link set dev up/down` | Read and modify interface/route state. |
| `hostnamectl` | `status`, `set-hostname` | Reads/writes hostname in network store. |
| `ping` | `-c` | Simulated reachability based on routing table, interface state, and DNS. |

### Storage & LVM

| Command | Flags Supported | Notes |
|---------|----------------|-------|
| `lsblk` | — | Tree view of disks → partitions → LVs. |
| `blkid` | — | Shows UUID and filesystem type per block device. |
| `fdisk` | — | Interactive-mode stub. Creates one partition on a disk. |
| `mkfs` / `mkfs.xfs` / `mkfs.ext4` | — | Creates filesystem on partition or LV. |
| `mount` | `-a` | Mounts device to mountpoint. `-a` reads `/etc/fstab` node content. |
| `umount` | — | Unmounts by mountpoint or device. |
| `df` | `-h` | Shows mounted filesystem sizes. |
| `pvcreate` | — | Requires root. Creates PV from block device. |
| `vgcreate` | — | Requires root. Creates VG from one or more PVs. |
| `lvcreate` | `-L`, `-n` | Requires root. Creates LV within a VG. |
| `lvextend` | `-L`, `-r` | Extends LV. `-r` triggers filesystem resize (xfs_growfs / resize2fs simulation). |
| `pvs`, `vgs`, `lvs` | — | Display PV/VG/LV information. |

### SELinux

| Command | Flags Supported | Notes |
|---------|----------------|-------|
| `getenforce` | — | Returns current mode (Enforcing / Permissive). |
| `setenforce` | — | Accepts `0`/`1` or `Permissive`/`Enforcing`. Does not persist across lab reset. |
| `chcon` | `-t`, `-R` | Changes SELinux context on filesystem nodes. |
| `restorecon` | `-R`, `-v` | Restores context from persistent fcontext rules. `-v` prints relabeled paths. |
| `semanage` | `fcontext -a`, `fcontext -d`, `fcontext -l` | Manages persistent fcontext rules. |

---

## Known Gaps vs Real RHEL

See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for a complete list. Key gaps:

- No `tar`, `gzip`, `find`, `grep`, `awk`, `sed`, `vim`, `nano`
- No `cron` / `at` scheduling
- `usermod` only supports `-aG` (not `-u`, `-d`, `-s`, `-l`, etc.)
- `ln` creates symlinks only (no hard links)
- `fdisk` is simplified (single partition, no partition table type selection)
- No `firewalld` / `iptables`
- No `yum` / `dnf` package management
- No `/proc`, `/sys` pseudo-filesystem
- `su` and `passwd` do not perform real authentication
