# Changelog

All notable changes to RHCSA Simulator are documented here.

---

## [0.2.0] — 2026-05-17 — Stable Alpha Refinement

### Cleanup
- Removed dead `useFsStore` import from `engine/commands/ls.ts`
- Changed `NmcliConnection` to `import type` in `engine/commands/nmcli.ts`
- Removed unused `React` import from `TerminalView.tsx` (new JSX transform)
- Renamed `engine/selinux/utils.ts` → `selinuxUtils.ts` for discoverability
- Renamed `engine/parser/tokenizer.test.ts` → `tokenizerTests.ts` (removes misleading `.test.ts` extension for a file with no test runner)

### Refactoring
- Extracted `getDescendants()` and `getDescendantsAndSelf()` into `engine/fs/pathUtils.ts`
- Replaced 7 copy-pasted recursive directory traversal blocks across `chmod`, `chown`, `chcon`, `restorecon`, `rm`, `cp`, `mv` with calls to the shared helpers
- Extracted `formatCwd(cwd, user)` helper in `TerminalView.tsx`, eliminating 4x duplication of the home-directory tilde substitution logic

### Standardization
- Added missing sidebar categories: `Ownership`, `Filesystem`, `Troubleshooting` to match lab JSON `category` values
- Updated `app/layout.tsx` metadata: replaced default Next.js placeholder title/description with application-specific values and Open Graph tags

### Documentation
- Added `README.md` with feature list, architecture overview, lab workflow, and deployment instructions
- Added `ARCHITECTURE.md` with module map, data flow diagrams, state tier documentation, and key design decisions
- Added `RHCSA_COVERAGE.md` with per-command coverage table and known gaps
- Added `KNOWN_LIMITATIONS.md` with partial implementation notes, authentication caveats, and out-of-scope items
- Added `CHANGELOG.md`

---

## [0.1.0] — 2026-05-10 — Initial Alpha

### Added
- Three-panel layout: category sidebar, xterm.js terminal, lab objectives panel
- Virtual filesystem engine with 13 supported node operations
- Command engine: 45 command handlers across filesystem, users, networking, storage, SELinux, services
- 18 labs across 9 RHCSA domains (lab-01 through lab-19, lab-12 absent)
- Objective validation system with 28 validator types
- Progressive hint system (up to 3 hints per lab, revealed on demand)
- Lab selector dropdown with completion tracking
- `localStorage` persistence for completed lab IDs via Zustand persist middleware
- SELinux simulation: enforcing/permissive modes, fcontext rules, AVC denial simulation in systemctl
- LVM workflow: pvcreate → vgcreate → lvcreate → mkfs → mount → fstab
- Systemd simulation: service state machine, config-file dependency checks, journalctl log output
- Network simulation: nmcli connections, ip routing, hostnamectl, simulated ping reachability
