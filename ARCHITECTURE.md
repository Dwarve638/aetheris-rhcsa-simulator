# Architecture

## Overview

RHCSA Simulator is a single-page Next.js application. There is no backend. All Linux simulation logic runs in the browser as pure TypeScript functions that read and mutate Zustand stores.

---

## Module Map

```
src/
├── app/
│   ├── layout.tsx          Root layout — metadata, fonts, body wrapper
│   ├── page.tsx            Three-column shell: Sidebar | Terminal | LabDashboard
│   └── globals.css         Tailwind base import + scrollbar/body reset
│
├── components/
│   ├── sidebar/Sidebar.tsx         Category nav + progress bar
│   ├── terminal/TerminalView.tsx   xterm.js mount + input handler + prompt writer
│   └── lab/LabDashboard.tsx        Lab selector dropdown + objectives + hints + buttons
│
├── engine/
│   ├── parser/
│   │   ├── index.ts            executeCommand() — routes parsed input to handlers
│   │   ├── tokenizer.ts        Splits raw input into { command, args, flags, redirects }
│   │   └── tokenizerTests.ts   Self-contained test suite (not wired to a test runner)
│   │
│   ├── commands/
│   │   ├── index.ts            Command registry: maps string names to handler functions
│   │   ├── types.ts            CommandHandler type + CommandContext interface
│   │   ├── requireRoot.ts      Reusable root-privilege guard
│   │   └── *.ts                One file per command (ls, chmod, systemctl, nmcli, lvm, …)
│   │
│   ├── fs/
│   │   ├── useFsStore.ts       Virtual filesystem: nodes map, cwd, user, group
│   │   ├── pathUtils.ts        resolvePath, getDescendants, getDescendantsAndSelf
│   │   └── permissions.ts      canWriteInDir permission check
│   │
│   ├── system/
│   │   ├── useSystemStore.ts   Users (LinuxUser) and groups (LinuxGroup)
│   │   └── useServiceStore.ts  Systemd services: status, enablement, logs, config deps
│   │
│   ├── network/
│   │   └── useNetworkStore.ts  Interfaces, connections (NmcliConnection), routes, DNS
│   │
│   ├── selinux/
│   │   ├── useSELinuxStore.ts  Mode (Enforcing/Permissive) + persistent fcontext rules
│   │   └── selinuxUtils.ts     getMatchContext() — resolves context from fcontext rules
│   │
│   ├── storage/
│   │   └── useStorageStore.ts  Disks, partitions, PVs, VGs, LVs, filesystems, mounts
│   │
│   ├── validators/
│   │   └── index.ts            runValidators() — maps validator type strings to checks
│   │
│   └── types/
│       └── lab.ts              Lab JSON schema definition + validateLab()
│
├── state/
│   ├── useLabStore.ts          Lab progress (persisted), loadLab(), checkObjectives()
│   └── useTerminalStore.ts     Command history (in-memory), resetCounter
│
├── data/labs/
│   └── lab-01.json … lab-19.json   Lab definitions (lab-12 intentionally absent)
│
└── utils/
    └── cn.ts                   clsx + tailwind-merge helper
```

---

## Data Flow

### Command Execution

```
User types → TerminalView.onData(Enter)
  │
  ├─ addToHistory(line)                          [useTerminalStore]
  │
  └─ executeCommand(line, write, writeln, clear)  [engine/parser/index.ts]
       │
       ├─ parseCommand(line)                      [engine/parser/tokenizer.ts]
       │    └─ returns { command, args, flags, redirectOutput, appendOutput }
       │
       ├─ looks up commands[command]              [engine/commands/index.ts]
       │
       ├─ builds CommandContext { args, flags, cwd, user, group, fs, write, writeln, … }
       │
       ├─ calls handler(ctx)                      [engine/commands/*.ts]
       │    └─ reads/mutates engine stores directly
       │         useFsStore, useSystemStore, useServiceStore,
       │         useNetworkStore, useSELinuxStore, useStorageStore
       │
       └─ useLabStore.getState().checkObjectives()
            └─ runValidators(type, params, …6 stores…)  [engine/validators/index.ts]
                 └─ returns bool → marks objective complete → pushes to completedLabs
```

### Lab Loading

```
LabDashboard.loadLab(id)
  └─ useLabStore.loadLab(id)
       ├─ validateLab(data)      schema check
       ├─ applyLabState(data)    calls resetXxx() on every engine store
       │    ├─ useFsStore.resetFs(init.fs)
       │    ├─ useSystemStore.resetSystem(init.users, init.groups)
       │    ├─ useServiceStore.resetServices(init.services)
       │    ├─ useNetworkStore.resetNetwork(init.network)
       │    ├─ useSELinuxStore.resetSELinux(init.selinux)
       │    └─ useStorageStore.resetStorage(init.storage)
       └─ useTerminalStore.triggerReset()   → clears terminal, writes welcome prompt
```

---

## State Architecture

### Two Tiers

**UI state** (`src/state/`) — React-aware, some persisted:

| Store | Persisted | Contents |
|-------|-----------|----------|
| `useLabStore` | Yes (localStorage) | currentLabId, labData, objectives, hintIndex, completedLabs |
| `useTerminalStore` | No | history[], resetCounter |

**Simulation state** (`src/engine/*/`) — in-memory, reset on every lab load:

| Store | Contents |
|-------|----------|
| `useFsStore` | Virtual filesystem nodes, cwd, current user/group |
| `useSystemStore` | Linux users (uid, gid, groups, shadowMax) and groups |
| `useServiceStore` | Systemd services (status, enablement, logs, configPath, selinuxCheckPath) |
| `useNetworkStore` | Network interfaces, nmcli connections, routing table, DNS, hostname |
| `useSELinuxStore` | SELinux mode, persistent fcontext rules |
| `useStorageStore` | Block devices, partitions, PVs, VGs, LVs, filesystems, mount table |

### Context Injection vs Direct Store Access

Command handlers receive a `CommandContext` object that includes `fs` (a snapshot of `useFsStore.getState()`). However, other stores (`useSystemStore`, `useServiceStore`, etc.) are accessed directly via `getState()` inside each handler. This is an intentional design trade-off: injecting all stores into context would increase boilerplate; direct access works because all stores are singletons with synchronous reads.

---

## Lab JSON Schema

Each lab file must conform to the schema validated by `engine/types/lab.ts`:

```json
{
  "id": "lab-01",
  "title": "Basic User & Group Management",
  "category": "Users & Groups",
  "difficulty": 1,
  "estimatedTime": 15,
  "scenario": "...",
  "description": "...",
  "initialState": {
    "fs": { "/": { ... }, "/home/student": { ... } },
    "users": { "student": { ... } },
    "groups": { "student": { ... } },
    "services": { ... },
    "network": { ... },
    "selinux": { "mode": "Enforcing", "persistentFcontexts": [] },
    "storage": { ... }
  },
  "objectives": [
    { "description": "Create group 'developers'", "validator": "group_exists", "validatorParams": { "groupName": "developers" } }
  ],
  "hints": ["Try 'groupadd developers'", "..."]
}
```

---

## Validator System

`runValidators(type, params, ...stores)` is a pure function that maps validator type strings to store state checks. All objective validation is stateless — it reads current store state and returns a boolean.

Available validator types:

| Validator | Checks |
|-----------|--------|
| `file_exists`, `directory_exists`, `file_not_exists` | Filesystem node presence |
| `is_symlink`, `symlink_target` | Symlink type and target |
| `file_owner`, `file_group`, `file_permissions` | Node metadata |
| `user_exists`, `group_exists`, `user_exists_in_group` | System store |
| `user_max_password_age` | Shadow password aging |
| `service_running`, `service_enabled`, `service_failed` | Service store status |
| `log_contains` | Service log content |
| `hostname_equals`, `interface_up`, `ip_assigned`, `dns_configured` | Network store |
| `route_exists`, `host_reachable` | Routing table |
| `selinux_mode`, `context_matches`, `persistent_context_exists` | SELinux store |
| `lv_exists`, `vg_exists`, `pv_exists`, `filesystem_exists` | Storage store |
| `mount_exists`, `persistent_mount`, `filesystem_resized` | Mount table + fstab node |

---

## Key Design Decisions

**No test runner is configured.** `tokenizerTests.ts` contains a self-contained test suite (exported as `runTokenizerTests()`). It was written during development and has not been wired to Jest or Vitest. All validation currently happens at runtime.

**`lab-12` is intentionally absent.** The lab numbering has a gap; `lab-12` was planned but not implemented. The LABS registry in `useLabStore.ts` skips from `lab-11` to `lab-13`.

**Completed lab persistence is intentionally minimal.** Only the array of completed lab IDs is persisted to `localStorage`. Lab objectives, hint state, and terminal history are all in-memory and reset on page refresh. This prevents stale state from invalidating the simulator after lab content updates.
