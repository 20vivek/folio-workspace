# Folio | Ajaia AI-Native Full Stack Developer assessment

**Vivek Kumar Sahu** · 2.0viveksahu@gmail.com

Folio lets colleagues write, import and share documents with persistent formatting and protection against stale saves.

- [Drive folder](https://drive.google.com/drive/folders/16nHN4UcFvKKnyGmm-XA7mmis0RxeQJQG) · source in Folio-Source-Code.zip at the folder root. Extract to run.
- [Setup and demo](README.md) · [Architecture](ARCHITECTURE.md) · [AI log](AI_WORKFLOW.md)
- [Sample UTF-8 text](examples/sample-document.txt) · [Screenshots](screenshots/) · [Recording status](WALKTHROUGH_URL.txt)
- [Open Folio](https://folio-workspace.vivek-kumar-sahu.workers.dev). Video pending candidate recording. No submission has been sent.

## Reviewer path

As Alex create a document, rename it, apply formatting, save and refresh. Import the sample. Share with Sam, switch accounts and edit from Shared with me. Check that Jordan cannot open the URL. Return as Alex to revoke Sam. Demo identities are selectable by anyone. Use fictional content only.

## Acceptance record

Local Chrome automation passed both scenarios. Vitest passed six API tests. Type checking, production build, clean installation and Cloudflare dry run passed. No linter configured.

- [x] Application launches and completes the main workflow without observed page errors.
- [x] New document, editor title and dashboard rename.
- [x] Bold, italic, underline, headings 1–3, bullets and numbered lists persist after refresh.
- [x] Manual save, autosave, reopening, network retry and stale revision protection.
- [x] Text import and unsupported extension rejection.
- [x] Owner display, sharing, recipient list, collaborator edits and unrelated-user denial.
- [x] Sharing survives refresh and a separate local Worker restart. Revocation blocks access.
- [x] Visible error messages for invalid import, failed save, conflict and denied access.
- [x] Desktop, tablet and phone layouts in Chrome, including 320, 360, 390, 768 and 1366 pixel widths. Physical devices and Safari unverified.
- [x] Production build, automated tests and clean README setup rehearsal. Independent reviewer experience remains unverified.
- [x] Public URL, hosted database persistence and remote permission tests. Both Chrome scenarios passed against the deployed Worker.
- [ ] Walkthrough link and final reviewer access check.

Conflict recovery is manual. No live merging or production authentication. With another 2–4 hours prioritize draft recovery, conflict comparison and further browser testing.
