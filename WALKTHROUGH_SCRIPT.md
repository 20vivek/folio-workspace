# Folio walkthrough | about four minutes

Before recording, open Folio as Alex, keep examples/sample-document.txt handy and open ARCHITECTURE.md and AI_WORKFLOW.md in adjacent tabs. Hide notifications. Use demo data only. If showing localhost, say so.

## 0:00–0:25 | Dashboard

“Hi, I’m Vivek Kumar Sahu. This is Folio, my document workspace for the Ajaia assessment. I focused on what happens when two people need to write and share a document. I’ll show how the work is saved, who can open it and what happens when someone loses access.”

## 0:25–1:20 | Create and save

Click New document. Call it Launch notes. Type Launch checklist and apply Heading 1. Press Enter. Add two bullets, Review copy and Confirm date. Select a phrase and apply bold.

“I’m using the Alex demo account. This document already has an ID in the database. I can change its title and use the toolbar to format text. Here I’m making a short checklist. Watch the status while I type. After a short pause Folio saves my changes. I can also click Save. Now I’ll refresh. The heading, bold text and bullets are still here.”

Copy the URL and go back.

## 1:20–1:50 | Import

Select Import and choose the sample file. Add a sentence, then wait for Saved.

“This is a plain text file. Folio uses the filename for the title and creates editable paragraphs. I kept this to UTF-8 text up to one megabyte. The server checks the file and treats its contents as text.”

## 1:50–2:40 | Share

Reopen Launch notes. Choose Can edit next to Sam and click Share, close the dialog and go back. Switch to Sam. Open Shared with me, add a line and wait for Saved.

“Alex owns the document. I’ve given Sam permission to edit. Here it is under Shared with me. Sam can save changes, but only Alex can rename it or manage access. These are demo accounts, so you can try each role without signing up.”

Switch to Jordan. Paste the copied link and reload.

“Jordan has no access. Even with the document address, the server won’t return the content.”

## 2:40–3:30 | Architecture

Show the diagrams and point to the share relationship.

“React handles the workspace and Tiptap handles writing. A Cloudflare Worker serves the app and the Hono API. D1 stores users, documents and shares. Each document has one owner. Each share connects a document to another user. The editor saves structured JSON, which lets Folio preserve formatting. Every save includes the revision that was opened. If another person has saved first, the server rejects the older write. The draft stays on screen so the writer can copy it before reloading.”

## 3:30–4:00 | AI workflow

Show the AI log and test results.

“I used OpenAI Codex to implement the app and run tests. One useful correction came from the phone screenshot. A style meant for small account labels also changed italic text in the editor. Codex corrected the style and reran the browser flow. Tests also covered losing a connection during save and editing in two tabs.”

## 4:00–4:30 | Close

“Folio supports shared editing at different times. It doesn’t merge live edits. The demo account switcher makes testing easy, but a real deployment for private work needs authentication. With more time I’d add a way to compare conflicting drafts and recover edits after a crash. Thanks for watching.”

## Record and deliver

On Mac press Shift–Command–5, choose Record Selected Portion, select a microphone in Options and record the browser. Stop from the menu bar. Review audio and remove any private information. Upload to YouTube as Unlisted or use a Loom link configured for viewer access. Test the link in a signed-out window. Replace the pending text in WALKTHROUGH_URL.txt and SUBMISSION.md. Update the live URL after deployment, refresh the ZIP and replace the Drive copies before sending.
