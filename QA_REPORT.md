# RHCSA Simulator — Manual QA Report

Methodology: Each lab was validated by static trace of the full command execution pipeline
(tokenizer → parser → command handler → state store → validator) rather than live browser
testing. All code paths were read directly. Bugs are reproducible from source; severity is
graded Critical / High / Medium / Low.

---

# Lab 01 — Basic User & Group Management

## Happy Path
PASS

Trace: `su root` → `groupadd developers` → `useradd -G developers alice` →
validators fire after each command via `checkObjectives`.

- `group_exists(developers)`: `sys.groups['developers']` set by groupadd ✓
- `user_exists(alice)`: `sys.users['alice']` set by useradd ✓
- `user_exists_in_group(alice, developers)`: `user.groups = ['alice', 'developers']` ✓

## Failure Case Testing
PARTIAL

- `useradd alice` as student (no root): "useradd: Permission denied." ✓
- `useradd -G nonexistent alice`: creates alice with broken group reference; no error — silent
  acceptance of nonexistent supplementary group (no validation in useradd) ✗
- `groupadd developers` as student: **succeeds silently** — groupadd has no root check ✗
  (real Linux: "groupadd: Permission denied")

## Reset Validation
PASS

`initialState: {}` → `resetSystem(null, null)` → falls into default path → defaultUsers/defaultGroups
restored. Alice and developers are gone after reset. ✓

## Persistence Validation
PASS

`completedLabs` is persisted via zustand/persist. In-session state (users, groups, fs) is
memory-only and lost on page refresh, which is expected simulator behavior.

## Realism Notes
- `su root` requires no password — documented limitation but notable gap
- `groupadd` has no root permission guard — any user can create groups; contradicts RHEL behavior
- GID for groupadd is `Math.floor(Math.random() * 1000) + 1000` — non-deterministic, changes each load

## Bugs Found
- **[HIGH] groupadd missing root check** (`src/engine/commands/groupadd.ts:4`) — no `user !== 'root'`
  guard; any user can create groups
- **[MEDIUM] useradd accepts nonexistent supplementary groups silently** — `-G badgroup` sets
  `user.groups` to include the nonexistent name with no error

## Suggested Improvements
- Add root check to groupadd
- Validate supplementary group names in useradd against `sys.groups`
- Add deterministic GID assignment (max existing GID + 1)

---

# Lab 02 — Shared Directory Permissions

## Happy Path
FAIL

**Root cause:** `resetSystem(null, groupsObj)` discards the `engineers` group entirely.

In `applyLabState`, `init.users` is undefined → `null`. `resetSystem(null, {engineers:{...}})` hits
the guard `if (!usersArr || !groupsArr)` — `!null = true` — and resets to `defaultUsers /
defaultGroups`, silently dropping the engineers group. The student then runs
`chown root:engineers /opt/projects` which fails: "chown: invalid group: 'engineers'". Lab is
unwinnable without manually running `groupadd engineers` first, which contradicts the scenario.

Validator obj-2 (`file_group: engineers`) and obj-3 (`file_permissions: rwxrwxr-x`) can never pass
via the intended solution path.

## Failure Case Testing
FAIL (blocked by initialization bug)

## Reset Validation
FAIL

Same root cause — reset also calls `applyLabState`, same bug fires.

## Persistence Validation
N/A

## Realism Notes
- `chmod 775` and `chown user:group` semantics are correct once the group exists
- `mkdir -p` correctly creates intermediate directories

## Bugs Found
- **[CRITICAL] resetSystem discards initialState groups when users key is absent**
  (`src/engine/system/useSystemStore.ts:74`) — the guard `!usersArr || !groupsArr` is too broad;
  a null users array should not discard a valid groups object
- **[CRITICAL] initialState.groups shape is Record<string, LinuxGroup> but resetSystem expects
  string[]** — even if the null guard were fixed, `groupsArr.forEach((g: string) => ...)` would
  call forEach on a plain object → `TypeError: groupsArr.forEach is not a function`

## Suggested Improvements
- Fix `resetSystem` to accept `Record<string, LinuxGroup>` and merge it over defaultGroups
  independently of whether users is null
- Align type signature with actual JSON format

---

# Lab 03 — Web Server Troubleshooting

## Happy Path
PASS

Trace: `su root` → `systemctl start httpd.service` (fails: configPath missing) →
`journalctl -u httpd.service` (shows log) → `touch /etc/httpd/conf/httpd.conf` →
`systemctl start httpd.service` (succeeds).

- Service start checks `service.configPath` and gate-keeps on `fsState.nodes[configPath]` ✓
- After touch, file exists → start succeeds → `setServiceState('active')` ✓
- Both validators pass: `file_exists` and `service_running` ✓

## Failure Case Testing
PASS

- `systemctl start httpd.service` before creating conf: fails correctly ✓
- `touch /etc/httpd/conf/httpd.conf` then `systemctl start httpd.service` → passes ✓
- `systemctl start httpd.service` as student: "polkit" auth failure output ✓

## Reset Validation
PASS

resetServices replaces all services with only httpd.service (status: inactive, no conf file).
resetFs restores the initialState fs (no httpd.conf). Clean slate. ✓

## Persistence Validation
PASS

## Realism Notes
- `journalctl -u httpd.service` as non-root returns "No journal files were found" — realistic
  RHEL 9 behavior for unprivileged users not in `adm` group
- AVC/configPath log messages are plausible
- `systemctl status` timestamp format is acceptable

## Bugs Found
- **[LOW] journalctl log prefix uses "server" instead of hostname** (`src/engine/commands/journalctl.ts:29`)
  — real output would prefix with the actual hostname

## Suggested Improvements
- Use `networkState.hostname` as prefix in journalctl output

---

# Lab 04 — Correcting System Ownership

## Happy Path
FAIL

**Root cause:** Lab 04 crashes on load.

`applyLabState` calls `resetSystem({bob:{...}}, {bob:{...}})`. Neither argument is null, so the
guard is skipped. The function then calls `groupsArr.forEach(...)` where `groupsArr` is a plain
object. JavaScript plain objects do not have `.forEach` →
`TypeError: groupsArr.forEach is not a function`.

This uncaught error propagates out of the Zustand action, through `loadLab`, and into the React
component tree. Lab 04 is completely non-functional.

## Failure Case Testing
N/A — crash prevents any testing

## Reset Validation
FAIL — same crash

## Persistence Validation
N/A

## Realism Notes
N/A

## Bugs Found
- **[CRITICAL] resetSystem crashes on lab load** (`src/engine/system/useSystemStore.ts:81`) —
  `groupsArr` is `Record<string, LinuxGroup>` but code calls `.forEach` which does not exist on
  plain objects → hard crash
- **[CRITICAL] resetSystem user object shape mismatch** (line 85-93) — code reads `u.name` but
  JSON has `u.username`; even if forEach worked, users would be created with undefined username

## Suggested Improvements
- Rewrite `resetSystem` to accept `Record<string, LinuxUser>` and `Record<string, LinuxGroup>`,
  using `Object.values()` and merging over defaults
- Fix field name: `u.name` → `u.username`

---

# Lab 05 — Managing Symbolic Links

## Happy Path
PASS

Trace: `su root` → `touch /var/log/system.log` → `ln -s /var/log/system.log /root/syslog`.

- touch creates file node correctly ✓
- `ln -s` with targetArg=`/var/log/system.log`, linkArg=`/root/syslog` →
  node created as `{type: 'symlink', content: '/var/log/system.log'}` ✓
- `is_symlink`: `node.type === 'symlink'` ✓
- `symlink_target`: `node.content === '/var/log/system.log'` ✓

## Failure Case Testing
PASS

- `ln /var/log/system.log /root/syslog` (without -s): "hard links not supported in simulator" ✓
- `touch /nonexistent/dir/file.log`: "No such file or directory" ✓
- `ln -s /var/log/system.log /root/syslog` as student: "Permission denied" — correct, /root is
  `drwx------` ✓

## Reset Validation
PASS

initialState fs provides /var/log and /root. Reset restores these, removes any created nodes.

## Persistence Validation
PASS

## Realism Notes
- `lrwxrwxrwx` permissions on symlinks is correct RHEL behavior ✓
- Content field used for symlink target is a clean internal representation

## Bugs Found
None

## Suggested Improvements
- Consider supporting `ln -sf` (force) for completeness

---

# Lab 06 — Service Persistence

## Happy Path
PASS

Trace: `su root` → `systemctl enable api.service` → `reboot`.

- `enable` sets `enablement: 'enabled'` ✓
- `reboot` iterates all services: if `enablement === 'enabled'` → `status: 'active'` with random PID ✓
- `service_enabled` validator: `s.enablement === 'enabled'` ✓
- `service_running` validator: `s.status === 'active'` ✓

## Failure Case Testing
PASS

- `reboot` without enabling: api.service stays `inactive` after reboot → validators fail ✓
- `systemctl enable api.service` as student: "Access denied" via polkit output ✓

## Reset Validation
PASS

initialState has api.service with `status: active, enablement: disabled`. Reset correctly restores
this state.

## Persistence Validation
PASS

## Realism Notes
- `reboot` does not re-check `configPath` or `selinuxCheckPath` constraints — a service that would
  fail to start (missing config or wrong SELinux context) will be marked `active` after reboot if
  enabled, which is unrealistic
- systemctl enable symlink output is realistic

## Bugs Found
- **[MEDIUM] reboot bypasses service start constraints** (`src/engine/system/useServiceStore.ts:67`)
  — enabled services with `configPath` or `selinuxCheckPath` failures are marked active after reboot
  without validation

## Suggested Improvements
- During reboot, re-run the same configPath/selinuxCheckPath checks used in `systemctl start`
  before marking a service active

---

# Lab 07 — File Archiving & Cleanup

## Happy Path
FAIL

**Root cause:** Hints omit `su root`. The destination `/root` has permissions `drwx------` owned
by root. `canWriteInDir(fs, sys, '/root')` returns false for student → cp fails with
"Permission denied". Obj-1 (`file_exists: /root/backup.txt`) never passes.

`rm -r /var/tmp/cache` would succeed for student (owns the directory, /var/tmp is wrwx world),
but cp must be fixed first.

## Failure Case Testing
PARTIAL

- `rm -r /var/tmp/cache` without -r: "Is a directory" ✓
- `cp /nonexistent`: "No such file or directory" ✓
- `cp /var/tmp/backup.txt /root/backup.txt` as student: "Permission denied" ✓ (correct behavior,
  wrong expected flow for lab)

## Reset Validation
PASS

initialState fs correctly sets up /var/tmp/backup.txt, /var/tmp/cache, /var/tmp/cache/data.bin,
and /root.

## Persistence Validation
PASS

## Realism Notes
- Sticky bit on /var/tmp is `drwxrwxrwt` — correct for /var/tmp
- `rm` does not enforce sticky bit semantics: it checks write permission on parent only, not
  whether a non-owner is deleting someone else's file. For this lab it doesn't matter (student
  owns cache), but it's a realism gap

## Bugs Found
- **[HIGH] Hints missing `su root` step** (`src/data/labs/lab-07.json`) — the cp destination is
  /root which requires root; hints never mention switching to root
- **[MEDIUM] rm does not implement sticky bit enforcement** (`src/engine/commands/rm.ts`) — any
  user with write access to parent can delete files owned by others in sticky directories

## Suggested Improvements
- Add "Switch to root" as hint index 0
- Implement sticky bit check in rm: if parent has sticky bit, only owner or root can delete

---

# Lab 08 — Advanced Symbolic Permissions

## Happy Path
PASS

Trace: `su root` → `chmod o-rwx /opt/scripts/deploy.sh`.

Starting: `-rwxr-xr-x`. applySymbolicChmod correctly processes `o-rwx`:
- `who='o', op='-', perms='rwx'`
- Sets o to `['-','-','-']`
- Result: `-rwxr-x---`

Validator `file_permissions`: `node.permissions.substring(1) === 'rwxr-x---'` ✓

## Failure Case Testing
PASS

- `chmod o-rwx /opt/scripts/deploy.sh` as student: "Operation not permitted" (not owner) ✓
- `chmod invalidmode /opt/scripts/deploy.sh`: "invalid mode" ✓
- `chmod 0 /opt/scripts/deploy.sh` → `----------` → obj fails (expected rwxr-x---) ✓

## Reset Validation
PASS

## Persistence Validation
PASS

## Realism Notes
- Symbolic and octal chmod both work correctly
- SUID/SGID/sticky bit handling in octal and symbolic modes is correct
- Permission-check gate (`node.owner !== user`) is realistic

## Bugs Found
None

## Suggested Improvements
- None

---

# Lab 09 — Network Configuration

## Happy Path
PASS

Trace: `su root` → `hostnamectl set-hostname webserver.local` →
`nmcli con mod "Wired connection 1" ipv4.addresses 192.168.1.50/24 ipv4.gateway 192.168.1.1 ipv4.method manual` →
`nmcli con up "Wired connection 1"`.

- Tokenizer correctly strips quotes; "Wired connection 1" becomes a single token ✓
- nmcli mod updates `ipv4Addresses`, `ipv4Gateway`, `ipv4Method` ✓
- `applyConnection` sets interface ipv4 to `192.168.1.50/24`, state UP ✓
- `hostname_equals` ✓, `ip_assigned` ✓, `interface_up` ✓

## Failure Case Testing
PASS

- `nmcli con mod` as student: "Not authorized" ✓
- `nmcli con up "nonexistent"`: "unknown connection" ✓
- Bringing up connection without setting gateway: `ip_assigned` passes, route may be partial ✓

## Reset Validation
PASS

initialState correctly wires up interfaces, routes, connections as Record<string, NmcliConnection>.

## Persistence Validation
PASS

## Realism Notes
- nmcli output format is close to real output
- Polkit-style auth denial for non-root is realistic
- Route construction in applyConnection correctly derives network address from IP ✓

## Bugs Found
None

## Suggested Improvements
- Add `nmcli device show` subcommand
- `nmcli con show --active` filter not implemented

---

# Lab 10 — SELinux Contexts & Services

## Happy Path
PASS

Trace: `su root` → `systemctl start httpd.service` (fails: SELinux AVC) →
`journalctl -u httpd.service` (shows AVC denial) →
`semanage fcontext -a -t httpd_sys_content_t "/custom/html(/.*)?"`  →
`restorecon -R /custom/html` → `systemctl start httpd.service` (succeeds).

- semanage adds fcontext entry: `{regex: '/custom/html(/.*)?', context: 'system_u:object_r:httpd_sys_content_t:s0'}` ✓
- getMatchContext('/custom/html') tests the regex; the base path `/custom/html` matches `^/custom/html(?:/\..*)? $` because the optional group is absent → returns `httpd_sys_content_t` context ✓
- restorecon sets the context on `/custom/html` ✓
- systemctl start re-checks SELinux context → passes → service goes active ✓

**Note:** getMatchContext has a regex transformation bug (see Bugs Found) but it does not break
this specific lab because only the root node `/custom/html` is being tested (not children).

## Failure Case Testing
PASS

- `systemctl start httpd.service` before semanage: "AVC denied" in logs ✓
- Permissive mode: `setenforce 0` → start bypasses SELinux check ✓

## Reset Validation
PASS

## Persistence Validation
PASS

## Realism Notes
- AVC log message format is accurate
- semanage fcontext -a -t pattern is correct RHEL syntax

## Bugs Found
- **[HIGH] getMatchContext regex transformation is broken for child paths**
  (`src/engine/selinux/utils.ts:10-18`) — the `.replace(/\./g, '\\.')` step runs after
  `(/.*)?` → `(?:/.*)? ` conversion, corrupting the `.*` inside the already-converted group.
  Result: `/custom/html(/.*)?` becomes regex `^/custom/html(?:/\..*)?$` which only matches paths
  containing a literal dot after the slash (`/custom/html/.foo`), not plain subdirectories like
  `/custom/html/index.html`. **This bug is latent in Lab 10 but fatal in Lab 19.**

## Suggested Improvements
- Fix getMatchContext: perform dot/star escaping FIRST on the raw fcontext regex, then convert the
  `(/.*)?` glob pattern to `(?:/.*)?`; or use a dedicated semanage-to-regex converter that handles
  the glob tokens before generic escaping

---

# Lab 11 — Logical Volume Management

## Happy Path
PASS

Trace: `su root` → `fdisk /dev/vdb` → `pvcreate /dev/vdb1` → `vgcreate data_vg /dev/vdb1` →
`lvcreate -n data_lv -L 5G data_vg` → `mkfs.xfs /dev/mapper/data_vg-data_lv` →
`mkdir /data` → `echo '/dev/mapper/data_vg-data_lv /data xfs defaults 0 0' >> /etc/fstab` →
`mount -a`.

- fdisk creates partition `vdb1` with size 10240 MB ✓
- pvcreate finds partition `vdb1` → PV size 10240 MB ✓
- vgcreate: VG size 10240 MB, freeMb 10240 ✓
- lvcreate: LV at `/dev/mapper/data_vg-data_lv`, 5120 MB ✓
- mkfs.xfs: filesystem created for the LV path ✓
- echo >> /etc/fstab: file created if absent, content correct ✓
- mount -a: reads fstab, `/data` exists → `store.mount(dev, '/data', 'xfs')` ✓
- All 5 validators pass ✓

## Failure Case Testing
PASS

- `pvcreate /dev/vdb1` without running fdisk first: partition `vdb1` doesn't exist, disk `vdb1`
  doesn't exist → PV created with sizeMb=0; subsequent vgcreate has 0-byte VG; lvcreate with 5G
  fails silently (freeMb < sizeMb) ✓ (correct failure, obscure error)
- `lvcreate` without vgcreate: "not found" silent fail ✓

## Reset Validation
PASS

initialState explicitly seeds disks, partitions, filesystems, mounts, pvs, vgs, lvs.
resetStorage correctly restores from this object.

## Persistence Validation
PASS

## Realism Notes
- fdisk is non-interactive — auto-creates one partition; real fdisk requires interactive input
- LVM command output formatting (pvs, vgs, lvs) is plausible but column widths are not aligned
- `mount -a` correctly checks if mount point directory exists in fs nodes

## Bugs Found
- **[MEDIUM] fdisk is non-interactive** (`src/engine/commands/fdisk.ts`) — real fdisk requires
  `n`, `p`, `1`, enter, enter, `w` sequence; simulator auto-partitions on a single command call.
  Students don't learn the interactive workflow.
- **[LOW] Skipping fdisk creates a 0-byte PV** — no error is shown; failure mode is opaque

## Suggested Improvements
- Add a brief note in the hint that fdisk is simplified in the simulator
- Print a warning if pvcreate is called on a device with size 0

---

# Lab 13 — Shared Team Directory

## Happy Path
PASS

Trace: `su root` → `groupadd developers` → `mkdir -p /opt/project` →
`chown root:developers /opt/project` → `chmod 2775 /opt/project`.

- SGID bit: `special & 2 = 2`; `g[2] = 'x' → 's'` → `drwxrwsr-x` ✓
- `file_permissions` validator: `permissions.substring(1) === 'rwxrwsr-x'` ✓

## Failure Case Testing
PASS

- `chmod 775` instead of `2775`: SGID not set → obj-4 fails ✓
- `chown root:nonexistent`: "invalid group" ✓

## Reset Validation
PASS

## Persistence Validation
PASS

## Realism Notes
- SGID bit calculation is correct for both numeric (2775) and symbolic (g+s) forms

## Bugs Found
- **[HIGH] groupadd has no root check** — same as Lab 01; student can create developers group
  without switching to root, bypassing the first real-world prerequisite

## Suggested Improvements
- Add root permission check to groupadd

---

# Lab 14 — Sticky Bit Troubleshooting

## Happy Path
PASS

Trace: `su root` → `chmod +t /var/uploads` (or `chmod 1777 /var/uploads`).

- `chmod +t`: `who='a', op='+', perms='t'`; isO=true path sets `o[2] = 'x' ? 't' : 'T'` = 't' ✓
- `chmod 1777`: special=1 (sticky); `o[2] = 'x' ? 't' : 'T'` = 't' ✓
- Result: `drwxrwxrwt` → `permissions.substring(1) === 'rwxrwxrwt'` ✓

## Failure Case Testing
PASS

- `chmod 777 /var/uploads`: no sticky bit → obj fails ✓
- `chmod +t /var/uploads` as student: "Operation not permitted" (not owner of root-owned dir) ✓

## Reset Validation
PASS

## Persistence Validation
PASS

## Realism Notes
- Sticky bit behavior is correctly simulated for both numeric and symbolic modes

## Bugs Found
None

## Suggested Improvements
- None

---

# Lab 15 — Broken SSH Authentication

## Happy Path
PASS

Trace: `chmod 700 /home/student/.ssh` → `chmod 600 /home/student/.ssh/authorized_keys`.

No `su root` required — files are owned by student. `hasPermission` check: `node.owner ===
user.username` → student can chmod own files ✓.

- `.ssh` permissions: `drwxrwxrwx` → `drwx------` ✓
- `authorized_keys`: `-rwxrwxrwx` → `-rw-------` ✓
- Both `file_permissions` validators pass ✓

## Failure Case Testing
PASS

- `chmod 755 /home/student/.ssh`: permissions are `rwxr-xr-x` → obj-1 fails (expected `rwx------`) ✓
- `chmod 644 /home/student/.ssh/authorized_keys`: `rw-r--r--` → obj-2 fails ✓

## Reset Validation
PASS

initialState correctly provides wide-open permissions as the broken starting state.

## Persistence Validation
PASS

## Realism Notes
- Excellent real-world scenario; permission values (700/600) exactly match SSH daemon requirements
- No root required — accurately reflects that owners can chmod their own files

## Bugs Found
None

## Suggested Improvements
- Could add `ls -la /home/student/.ssh` as an explicit step to make the diagnosis visible

---

# Lab 16 — Failed Service Recovery

## Happy Path
PASS

Identical code path to Lab 03 (configPath gate on systemctl start), applied to nginx.service.

- `systemctl start nginx` fails (configPath `/etc/nginx/nginx.conf` missing) ✓
- `touch /etc/nginx/nginx.conf` creates file ✓
- `systemctl start nginx` succeeds ✓

## Failure Case Testing
PASS

- Same pattern as Lab 03 ✓

## Reset Validation
PASS

## Persistence Validation
PASS

## Realism Notes
- Structurally identical to Lab 03; could be differentiated more (e.g., wrong config content,
  port conflict, SELinux issue instead of missing file)

## Bugs Found
None

## Suggested Improvements
- Vary the failure mode from Lab 03 to teach a different diagnostic path

---

# Lab 17 — DNS Resolution Failure

## Happy Path
FAIL

**Root cause:** `initialState.connections` in lab-17.json is a JSON array but `NetworkState.connections`
is typed as `Record<string, NmcliConnection>`. `resetNetwork` stores the array as-is. When
the student runs `nmcli con mod eth0 ...`, the handler does:

```
if (!net.connections[connName]) { writeln("Error: unknown connection..."); return; }
```

Array lookup by string key `'eth0'` returns `undefined`. The command exits with
"Error: unknown connection 'eth0'". Same for `nmcli con up eth0`.

Neither `dns_configured` nor `host_reachable` validators can pass. Lab is unsolvable.

## Failure Case Testing
N/A — broken initialization

## Reset Validation
FAIL

Same root cause.

## Persistence Validation
N/A

## Realism Notes
N/A

## Bugs Found
- **[CRITICAL] initialState.connections is an array in lab-17.json** (`src/data/labs/lab-17.json:40`)
  — must be `Record<string, NmcliConnection>` (keyed by connection name), consistent with lab-09
- **[MEDIUM] NmcliConnection fields incomplete in lab-17** — missing `autoconnect`, `ipv4Method`,
  `ipv4Addresses`, `ipv4Gateway`, `ipv4Dns`, `active` fields; would need to be filled to function

## Suggested Improvements
- Convert connections from array to object keyed by connection name, matching lab-09 structure:
  ```json
  "connections": {
    "eth0": { "name": "eth0", "uuid": "uuid-eth0", "type": "ethernet",
              "device": "eth0", "autoconnect": true, "ipv4Method": "manual",
              "ipv4Addresses": ["192.168.1.100"], "ipv4Gateway": "192.168.1.1",
              "ipv4Dns": [], "active": true }
  }
  ```

---

# Lab 18 — Full Filesystem Expansion

## Happy Path
PASS

Trace: `su root` → `lvextend -l +100%FREE -r /dev/mapper/vg0-lv_root`.

Tokenizer: `-l` is VALUE_FLAG for lvextend → `flags.l = '+100%FREE'`; `-r` is boolean.
lvextend finds LV (pre-seeded in initialState), matches `extents === '+100%FREE'` →
`addMb = vgData.freeMb = 5120`. Extends LV and (with -r flag) calls `createFilesystem` at
`lv.sizeMb + addMb = 15360 MB`.

`filesystem_resized` validator: `fsData.sizeMb (15360) >= 15360` ✓

## Failure Case Testing
PASS

- `lvextend -L +5G` without valid LV path: "not found" ✓
- `lvextend -l +100%FREE -r /dev/mapper/vg0-lv_root` without -r: LV extended but filesystem NOT
  resized; validator fails on filesystem size ✓

## Reset Validation
PASS

initialState provides complete LVM state: pre-existing PV, VG with 5120 freeMb, LV at 10240 MB.

## Persistence Validation
PASS

## Realism Notes
- `lvextend -l +100%FREE -r` with automatic filesystem resize is accurate RHEL behavior
- Output message showing old and new sizes is realistic

## Bugs Found
None

## Suggested Improvements
- None

---

# Lab 19 — SELinux Web Root Repair

## Happy Path
FAIL

**Root cause:** `getMatchContext` regex transformation bug (also flagged in Lab 10) is fatal here.

The default fcontext `/var/www(/.*)?` is transformed to regex `^/var/www(?:/\..*)?$`. This matches
`/var/www` itself and paths like `/var/www/.htaccess`, but NOT `/var/www/html` or
`/var/www/html/site` (which do not have a literal dot immediately after the slash).

`restorecon -Rv /var/www/html/site` calls `getMatchContext('/var/www/html/site')`, which tests
the broken regex → no match → falls back to `'unconfined_u:object_r:default_t:s0'`. The node's
context is set to `default_t`, not `httpd_sys_content_t`.

`context_matches` validator: `node.selinuxContext.split(':')[2] === 'httpd_sys_content_t'` → FAIL.

Lab is **unsolvable**.

## Failure Case Testing
N/A — broken

## Reset Validation
PASS (reset itself works; it's the restorecon result that's wrong)

## Persistence Validation
N/A

## Realism Notes
N/A

## Bugs Found
- **[CRITICAL] getMatchContext regex transformation corrupts (/.*)?  patterns**
  (`src/engine/selinux/utils.ts:10-13`) — the three-step transformation (special-case replace,
  dot-escape, star-escape) runs in the wrong order; the dot-escape and star-escape steps corrupt
  the `(?:/.*)` group that was just inserted. The correct regex for `/var/www(/.*)?` should be
  `^/var/www(?:/.*)?$`; the actual generated regex is `^/var/www(?:/\..*)?$`.

  **Fix:** reverse the order — escape raw dots/stars first, THEN convert the semanage glob
  `(/.*)?` to the regex group `(?:/.*)?`; or protect the converted group from the subsequent
  replacement steps.

## Suggested Improvements
- Fix the transformation in utils.ts
- After fixing, verify lab-10 recursive behavior (children of /custom/html) also works
