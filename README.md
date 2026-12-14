# Ledger UI

The web front of [ledger-go](https://github.com/sundayprincedev/ledger-go), a write-ahead, double-entry ledger written in Go. It lets anyone run the ledger, break it on purpose, and watch it recover, without pulling the code.

Live: https://ledger-ui-production-f4c31f07.up.railway.app

Reach Me: sundayprincedev@gmail.com

## What it is

- One shared live server, not a sandbox. There is a single ledger behind this page, so when someone crashes it, everyone watching sees the crash and the restart.
- **Control** is the main page. The buttons run the seeded transfers, crash the process, stop it gracefully, start it again, put a wrong balance into memory and rebuild the balances from the journal, or damage one byte of a journal record. "Arm faults" opens a small window with four faults: a slow disk, a failed write, a failed fsync, and a power cut in the middle of a write.
- The terminal under the buttons shows the same lines the Go program prints. Every job prints a `job` line, then one `step` line for each stage of the write pipeline (intent, register, currency, kyc, split, convert, build_entry, validate_entry, marshal, append, apply, complete), with what that stage decided, such as the house cut or the converted amount.
- **Test data** shows every account with its balance before the run and its live balance after. The opening balances and the transfers can be edited, and the server restarts with the changes. The KYC limits, exchange rates, minimums and the house cut are set in the Go code, so they are shown read-only.
- **Journal** shows `ledger.log` as it is on disk, one record per line, and marks a half-written record or one whose checksum fails.
- **Errors** shows `errors.jsonl` as it is on disk: every failed job with its full error chain, and every startup and shutdown marker. A startup with no shutdown marker before it is recorded as a crash.

## How it talks to the server

The page only calls `/api` on its own address. The terminal, the server's state and file changes arrive over one Server-Sent Events stream at `/api/events`. Buttons are plain `POST` requests. In development, Vite forwards `/api` to the Go server on `localhost:8080`. In production, Caddy serves the built files and forwards `/api` to the ledger service over Railway's private network, so the browser never needs to know where the ledger runs.

## Run

Start the ledger server from the ledger-go repo:

```bash
go run ./cmd/ledger -serve
```

Then start the UI:

```bash
npm install
npm run dev
```

and open http://localhost:5178.

## Deploy

The `Dockerfile` builds the page with Node and serves it with Caddy (`Caddyfile`). Caddy listens on `PORT` and forwards `/api` to the address in `LEDGER_API`, which on Railway is the ledger service's private address, for example `http://ledger.railway.internal:8080`.

## Built with

React, TypeScript, Vite and Tailwind. No UI library and no state library: the page keeps one snapshot of the server's stream and React reads it with `useSyncExternalStore`.
