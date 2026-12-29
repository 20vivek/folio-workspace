# Folio — A collaborative document workspace

**Ajaia LLC · AI-Native Full Stack Developer Assessment**  
Vivek Kumar Sahu · 2.0viveksahu@gmail.com

[Open the live app](https://folio-workspace.vivek-kumar-sahu.workers.dev) · [Source ZIP](https://drive.google.com/file/d/1fyVfrkoSTjDJmN-ImA5NWHPYIo9Kyat4/view?usp=drivesdk) · [Submission folder](https://drive.google.com/drive/folders/16nHN4UcFvKKnyGmm-XA7mmis0RxeQJQG)

Folio lets a team write, import and share documents. The owner controls access, collaborators can edit, and a stale save cannot overwrite a newer revision.

The live demo opens without registration. Anyone can select any demo identity, so use fictional content only. Drive reviewer access is pending.

[Watch the narrated walkthrough (4:30)](https://drive.google.com/file/d/1Z-Ba7abe0E-FOFIOrzWAeX_U7VgbZPuQ/view?usp=drivesdk) · Recorded on an isolated local instance with AI narration generated from the candidate’s voice sample.

## Try the core workflow

1. As **Alex Morgan**, create a document and give it a title. Add a heading, bold text and a list. Save, refresh and check the formatting.
2. Copy the document URL. Open **Share** and select **Can edit** for **Sam Taylor**, then click **Share**.
3. Return to the dashboard and switch to Sam using the demo account menu. Open **Shared with me**, edit the document and wait for **Saved**.
4. Switch to **Jordan Lee** and reload the copied URL in the same tab. Folio should deny access.
5. Switch back to Alex, verify Sam’s edit and revoke Sam’s access. Sam’s next read or save should fail.
6. Import a nonempty UTF-8 .txt file up to 1 MiB. A sample is included in the examples folder. Rename the imported document and search for its new title.

7. Click **Private** in the Access column to try public viewing or editing. Use **Copy public link** to verify access, then switch back to Private.
8. Use the trash button on a disposable document or select multiple test documents and choose **Delete selected**. Confirm only after reviewing the list. Deletion is permanent.

## Engineering decisions

React, TypeScript, Vite and Tailwind power the responsive dashboard. Tiptap loads when a document opens. A Hono API runs on Cloudflare Workers and stores users, documents and sharing relationships in D1.

The server validates structured editor JSON and determines ownership from the selected demo identity. Each update checks permission and revision in one database write. If another tab saved first, the API returns HTTP 409 and leaves the local draft visible for manual recovery.

## AI-assisted development

OpenAI Codex implemented the application and tests from the assessment brief. Chrome screenshots revealed that a global text style moved italic words onto separate lines. Scoping the style fixed the editor. Loading Tiptap on demand also reduced initial JavaScript from about 629 KB to 205 KB before compression.

## Supporting materials

[README](https://docs.google.com/document/d/16hm30egSESuoFl-09GfE-XMoKPo5ZtUb/edit?usp=drivesdk&ouid=102388713299529976220&rtpof=true&sd=true) · [Architecture](https://docs.google.com/document/d/1UaoHf3iujOHjjDaBwRg21hEx-bqMRQma/edit?usp=drivesdk&ouid=102388713299529976220&rtpof=true&sd=true) · [AI workflow](https://docs.google.com/document/d/1Ssjf938F-k_U-Brxn3s72EgE_iuuackq/edit?usp=drivesdk&ouid=102388713299529976220&rtpof=true&sd=true) · [Screenshots](https://drive.google.com/drive/folders/1zAaGaZnmEv6VtPn6DHolFFxeXaaklwfz) · [Sample files](https://drive.google.com/drive/folders/19iu2ivNuXJ3rUbjlMSxxZdOQFsZPsYmf)

For local review, extract the ZIP and use Node.js 22.13 or later with npm.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

## Acceptance record

Local Chrome automation passed all four scenarios, including keyboard focus and touch navigation. Vitest passed nine API and migration tests. Type checking, production build, clean installation and Cloudflare dry run passed. No linter configured.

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
- [x] Public URL, hosted database persistence and remote permission tests. The original two workflows passed on the initial deployment. Keyboard and touch navigation passed on the refined release. The hosted access and deletion scenario passed on repeat.
- [x] Walkthrough uploaded to Drive.
- [ ] Final reviewer access check.

Conflict recovery is manual. No live merging or production authentication. With another 2–4 hours prioritize draft recovery, conflict comparison and further browser testing.
