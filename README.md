# RHCSA Simulator

A browser-based Linux administration practice environment for Red Hat Certified System Administrator (RHCSA) exam preparation. No VM, no installation, no cloud account — runs entirely in your browser.

---

## Overview

RHCSA Simulator provides a realistic terminal experience with a simulated Linux filesystem, user/group system, SELinux engine, network stack, systemd service manager, and LVM storage subsystem. Every command runs against an in-memory virtual environment that resets cleanly between labs.

---

## Screenshots

> *Three-panel layout: category sidebar → terminal → lab objectives*

```
┌─────────────────┬──────────────────────────────┬──────────────────────┐
│  RHCSA          │                              │  Lab: Basic User &   │
│  Simulator      │  Welcome to the RHCSA        │  Group Management    │
│                 │  Practice Platform.          │                      │
│  Categories     │                              │  Scenario            │
│  ─────────────  │  [student@server ~]$         │  Create the          │
│  Users & Groups │  useradd -G devs alice       │  'developers' group  │
│  Permissions    │  [student@server ~]$         │  and user 'alice'... │
│  Ownership      │  id alice                    │                      │
│  Filesystem     │  uid=1001(alice)             │  Objectives          │
│  Networking     │  gid=1001(alice)             │  ○ Create group devs │
│  Storage        │  groups=1001(alice),         │  ✓ Create user alice │
│  Services       │   1002(devs)                 │  ○ Add alice to devs │
│  SELinux        │                              │                      │
│  Troubleshoot.. │  [student@server ~]$ _       │  [Hint] [Reset Lab]  │
│                 │                              │                      │
│  Progress       │                              │                      │
│  ─────────────  │                              │                      │
│  3 / 18 Labs    │                              │                      │
└─────────────────┴──────────────────────────────┴──────────────────────┘
```

---

## Feature List

- **50+ simulated commands** — `useradd`, `chmod`, `systemctl`, `nmcli`, `lvcreate`, `semanage`, and more
- **18 structured labs** across 9 RHCSA domains
- **Real objective validation** — each lab checks actual simulator state, not command history
- **Contextual hints** — progressive hints revealed on demand without spoiling the solution
- **Lab persistence** — completed labs are saved to `localStorage` across sessions
- **Instant reset** — labs restore to a clean initial state in one click
- **Browser-only** — zero backend, zero accounts, zero network requests during use
- **SELinux simulation** — enforcing/permissive modes, `chcon`, `restorecon`, `semanage fcontext`
- **LVM workflow** — `pvcreate` → `vgcreate` → `lvcreate` → `mkfs` → `mount` → `fstab`
- **Systemd simulation** — service start/stop/enable/disable, config-file dependency checks, AVC denial simulation

---

## Architecture Overview

```
src/
├── app/                    Next.js app router (layout, page, globals.css)
├── components/
│   ├── sidebar/            Category nav + overall progress indicator
│   ├── terminal/           xterm.js terminal widget + command dispatcher
│   └── lab/                Lab selector, objectives, hints, reset button
├── engine/
│   ├── commands/           ~45 individual command handler modules
│   ├── parser/             Tokenizer + command dispatcher
│   ├── fs/                 Virtual filesystem (Zustand store + path utils)
│   ├── system/             Users, groups, systemd services (Zustand stores)
│   ├── network/            Interfaces, connections, routes (Zustand store)
│   ├── selinux/            Mode, fcontext rules, context matching
│   ├── storage/            Disks, PVs, VGs, LVs, mounts (Zustand store)
│   ├── validators/         Objective validation functions
│   └── types/              Lab JSON schema + validator
├── state/
│   ├── useLabStore.ts      Lab progress (persisted to localStorage)
│   └── useTerminalStore.ts Command history + terminal reset trigger
├── data/labs/              18 lab JSON files defining scenarios
└── utils/                  cn() class name helper
```

**Command execution path:**
```
TerminalView → executeCommand() → tokenizer → commands[cmd](ctx)
                                               ↓
                                  engine stores mutated
                                               ↓
                              useLabStore.checkObjectives()
                                               ↓
                              validators check store state → mark complete
```

---

## Supported RHCSA Domains

| Domain | Labs | Key Commands |
|--------|------|--------------|
| Users & Groups | lab-01 | `useradd`, `groupadd`, `usermod`, `id`, `groups`, `chage` |
| Permissions | lab-02, lab-08, lab-13, lab-14 | `chmod`, `chown`, `umask` |
| Ownership | lab-04 | `chown`, `chgrp` |
| Filesystem | lab-05, lab-07 | `ln -s`, `cp`, `rm`, `mv`, `mkdir` |
| Networking | lab-09, lab-17 | `nmcli`, `ip`, `hostnamectl`, `ping` |
| Storage / LVM | lab-11, lab-18 | `lsblk`, `fdisk`, `pvcreate`, `vgcreate`, `lvcreate`, `mkfs`, `mount`, `df` |
| Services | lab-03, lab-06, lab-16 | `systemctl`, `journalctl` |
| SELinux | lab-10, lab-19 | `getenforce`, `setenforce`, `chcon`, `restorecon`, `semanage` |
| Troubleshooting | lab-15 | File permission diagnosis and repair |

---

## How Labs Work

1. **Select a lab** from the dropdown in the lab panel header
2. **Read the scenario** — each lab describes a broken or incomplete system state
3. **Use the terminal** to diagnose and fix the problem with real Linux commands
4. **Objectives auto-validate** — the simulator checks store state after every command
5. **Request hints** — up to 3 progressive hints available without revealing the full solution
6. **Reset anytime** — restores the exact initial broken state defined in the lab JSON

Each lab is a self-contained JSON file (`src/data/labs/`) that specifies:
- `title`, `category`, `difficulty`, `estimatedTime`
- `scenario` — prose description of the broken system
- `initialState` — complete state snapshot applied to all engine stores at load time
- `objectives` — array of validator calls that define success criteria
- `hints` — progressive textual hints

---

## Browser-Only Execution

The simulator runs entirely in the browser. There is no server, no API, no file system access, and no network requests during use. All state lives in Zustand stores (in-memory) and Zustand `persist` middleware (`localStorage`) for progress tracking.

**What this means in practice:**
- Commands run synchronously against JavaScript objects, not a real kernel
- File I/O, process management, and network calls are simulated
- `reboot` resets service states; it does not reload the page
- Passwords are not stored or hashed — `passwd` and `su` simulate the UI only
- All lab state is lost on page refresh (except completed lab IDs)

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

**Production build:**
```bash
npm run build
npm start
```

**Deploy to Vercel:** Push to GitHub and connect the repository in the Vercel dashboard. No environment variables required.

**Deploy to Netlify:** Connect the repository. Set build command to `npm run build` and publish directory to `.next`.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS v4 |
| Terminal | xterm.js v6 + FitAddon |
| State | Zustand v5 (with persist middleware) |
| Icons | Lucide React |
| Language | TypeScript 5 |
