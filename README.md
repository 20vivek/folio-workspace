# Folio

A collaborative document workspace by Vivek Kumar Sahu for Ajaia’s AI-Native Full Stack Developer assessment. The goal is to demonstrate a small, testable writing and sharing workflow from browser to persistent storage.

[Open Folio](https://folio-workspace.vivek-kumar-sahu.workers.dev) · The initial two workflows passed on the public Worker with remote D1. The refined release passed the hosted navigation test and all three local Chrome scenarios. The screenshots show local Chrome with real D1 writes.

![Document list](screenshots/dashboard.png)
![Writing surface](screenshots/editor.png)

[Sharing](screenshots/sharing.png) · [Recipient](screenshots/recipient.png) · [Text import](screenshots/import.png) · [Tablet](screenshots/tablet.png) · [Phone](screenshots/mobile.png) · [Narrow editor](screenshots/phone-editor.png)

## Run locally

Use Node 22.13+ (tested on 22.23.3), npm 10 and a modern browser. Install Chrome for browser tests. Unzip the source, open the directory containing package.json and run these commands.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Open the URL Wrangler prints, normally http://127.0.0.1:8787. No login or environment values are needed locally. Migrations create tables and the repeatable seed adds three users. D1 persists under .wrangler/state across restarts. Restart dev after frontend changes to rebuild static assets. Keep this directory out of source control.

The lockfile pins React 19, TypeScript 5, Vite 7, Tailwind 4, Lucide, Tiptap 3, Inter, Hono 4, Wrangler 4, Vitest and Playwright. The Worker receives DB through wrangler.jsonc. The configured database ID identifies the deployed instance. Local development uses separate storage.

## Five-minute review

1. Start as Alex Morgan (alex@folio.demo). Select **New document**, edit the title and type a heading and list. Try bold, italic, underline, undo, redo and clear formatting. Save with the button or Cmd/Ctrl+S. Wait for Saved and reload.
2. Use **Share** to give Sam Taylor (sam@folio.demo) edit access. Copy the editor URL. Go back and use the demo account button at bottom left or the avatar on mobile.
3. As Sam, open **Shared with me**, edit and wait for autosave. Only the owner can rename or change sharing. Switch to Jordan Lee (jordan@folio.demo) and reload the copied URL in that tab. Expect an access error.
4. Return as Alex, verify the edit and revoke Sam. Sam’s next read or save will fail. Import [the sample](examples/sample-document.txt), then use the pencil to rename it. Search and compare **My documents** with **All documents**. Lists are ordered by last change.
5. For a conflict, open the same document in two Alex tabs. Save in one, then edit in the other. Copy unsaved work elsewhere before reloading and reconciling it manually.

## Checks

```sh
npm test
npm run typecheck
npm run build
npm run e2e
npx wrangler deploy --dry-run
```

Vitest exercises Hono through a Node SQLite test adapter. Playwright builds and starts an isolated local Worker on port 8791, migrates and seeds temporary D1 storage and runs Chrome. Set CAPTURE=1 when running e2e to replace screenshots. No lint script is configured.

## Deploy a separate copy to Cloudflare

Use a free Workers account with D1 and workers.dev enabled. Use only demo data. Anyone can assume any demo identity. No secrets belong in the repository.

```sh
npx wrangler login
npx wrangler whoami
npx wrangler d1 create folio
```

Copy the returned database ID into the existing DB entry in wrangler.jsonc, replacing the original deployment ID. Keep one DB binding. Choose an available Worker name if needed. If the database already exists, use its ID after confirming it belongs to this project.

```sh
npx wrangler d1 migrations apply folio --remote
npx wrangler d1 execute folio --remote --file seed.sql
npm run deploy
```

Check the printed HTTPS URL and /api/health in a private window. Repeat the review above, including a second browser session and reload. Add the verified URL to README and SUBMISSION before final packaging. Worker requests, CPU, D1 reads, writes and storage are quota-limited. Monitor usage and avoid paid upgrades. Public demo writes can consume quota.

## Scope

UTF-8 .txt only, nonempty, up to 1 MiB and 20,000 lines. Each line becomes a paragraph. Filenames without extensions and titles must be 1–120 characters after trimming. Encoding and formatting can expand content beyond the 1.8 MB JSON limit. Request limit is 1.9 MB. Imported HTML remains literal text.

Identity is per tab and spoofable. The app checks access for each selected identity. It has no real authentication, offline recovery, live sync or automatic merge. Refresh before editing someone else's latest changes. A browser warning helps protect pending work but cannot guarantee recovery after a crash. Next priorities are authenticated sessions, rate limits and recovery of local drafts.

[Architecture](ARCHITECTURE.md) · [AI workflow](AI_WORKFLOW.md) · [Submission](SUBMISSION.md)
