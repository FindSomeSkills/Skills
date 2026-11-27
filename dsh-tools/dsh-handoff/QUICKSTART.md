# Quickstart

Four steps per machine, once. After that it is two commands.

```
git clone <your-private-repo> ~/.dsh/handoff
npm i -g @mrwilliam/dsh-handoff
dsh-handoff config --device <this machine> --mailbox ~/.dsh/handoff --port <your DSH port> --restart manual
dsh-handoff status
```

`config` also needs the path mapping — the other machine's project folder onto a local one. Absolute paths; in JSON a backslash is written twice:

```
{ "cwdMap": [ { "from": "/Users/me/Documents/Knowledge Base", "to": "C:\\Knowledge base" } ] }
```

Longest prefix wins, and the prefix must stop on a path boundary. With no matching entry the import stops at exit 2 instead of guessing.

## Sending

```
dsh-handoff send --ids <session-id>
dsh-handoff sync
```

`send` writes one ticket under `outbox/<device>/<stamp>/`. It does not touch the session file — the header is only rewritten on the receiving side, so the original keeps its hash.

To find a session id: `dsh-handoff status` lists every one with its title and frame count.

## Receiving

```
dsh-handoff inbox          # pulls the mailbox first
dsh-handoff receive <ticket> --yes
```

On Windows, if DSH is running, `receive` schedules a one-shot task that stops it, imports, starts it again, and checks the port — about fifteen seconds. On macOS the restart is manual, so `--restart manual` is the honest setting; stop DSH yourself first.

Exit 4 means the tool found signs that DSH is in use. Stop it properly. `--i-stopped-dsh` exists for the case where you are certain it is stopped and the probe is wrong — do not use it to skip a running service.

## After the import

Three things to check, in this order:

1. the session opens and the history scrolls back — not just the title
2. fork it once and send a message: the fork reuses the working directory, so a reply proves the mapped path exists and is writable
3. the source machine's file hash is unchanged

If the session sits in no workspace, nothing owned that path yet: open that project folder in the app once.

## Two machines changed the same session

Judged by bytes, not timestamps. If your copy is a prefix of the incoming one it is older and gets replaced. Otherwise they diverged: your file is untouched and the incoming one lands beside it as `session.<id>.incoming-<stamp>`. Keeping both is deliberate.

## Upgrading

```
npm i -g @mrwilliam/dsh-handoff@latest
dsh-handoff status
```

The mailbox layout and the ticket format have not changed between 0.1.0 and 0.1.5. If a future version does change them, the CHANGELOG will say so and this file will get a migration note.

The DSH plugin half lives in `plugin/` inside this directory. If you linked it into a profile, point the profile at the new version and restart DSH; that step needs a restart, so do it when you are ready.

## Removing

```
npm rm -g @mrwilliam/dsh-handoff
dsh plugin --profile web remove dsh-handoff-panel
```

Neither touches the mailbox nor the sessions you already imported.
