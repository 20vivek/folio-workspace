# Folio — Collaborative Document Workspace

**[Open the live demo](https://folio-workspace.vivek-kumar-sahu.workers.dev)** · [Architecture](ARCHITECTURE.md) · [AI workflow](AI_WORKFLOW.md)

Write and format documents, import plain text, and share work with viewers or editors. Folio runs on Cloudflare Workers with persistent D1 storage.

**Try it without signing up.** Create a document as Alex, share it with Sam, then switch demo accounts to check access. Anyone can use any demo identity, so keep sensitive information out of the workspace.

Built by Vivek Kumar Sahu for Ajaia’s AI-Native Full Stack Developer assessment.

## Features

- Rich-text editing with headings, lists, keyboard shortcuts and autosave
- Revision checks that protect newer edits from stale saves
- Private invitations and public links with view or edit permissions
- Search, ownership filters and confirmed deletion for one or several documents
- Responsive layouts for desktop, tablet and phone

## Screenshots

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
2. Open **Share**, choose **Can edit** beside Sam Taylor (sam@folio.demo) and click **Share** on his row. Copy the editor URL. Go back and use the demo account button at bottom left or the avatar on mobile.
3. As Sam, open **Shared with me**, edit and wait for autosave. Only the owner can rename or change sharing. Switch to Jordan Lee (jordan@folio.demo) and reload the copied URL in that tab. Expect an access error.
4. Return as Alex, verify the edit and revoke Sam. Sam’s next read or save will fail. Import [the sample](examples/sample-document.txt), then use the pencil to rename it. Search and compare **My documents** with **All documents**. Lists are ordered by last change.
5. For a conflict, open the same document in two Alex tabs. Save in one, then edit in the other. Copy unsaved work elsewhere before reloading and reconciling it manually.

## Access and deletion

Click the Access value on an owned document or open Share in the editor. Private means only the owner and named collaborators. New invitations start at View only. Choose Can edit to allow content changes. Owners alone can rename, manage access and delete. Public documents appear for all demo accounts. Copy public link opens the document with just its public permissions.

Public access is a minimum. A named editor can still edit a public view-only document through their account. Public editing allows anyone to edit, even if their individual role is viewer. Change back to Private to disable the public link. Individual grants stay in place. Demo identity switching makes this unsuitable for confidential data.

The trash button opens a permanent deletion confirmation. Alternatively check owned documents and click Delete selected. Select all covers the current filtered list of owned documents. Up to 500 documents can be deleted per request. If any revision has changed, reload and reselect. Deletion also removes all attached shares.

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
