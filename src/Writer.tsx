import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  ArrowLeft,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  RemoveFormatting,
  UserPlus,
  Save,
} from "lucide-react";
import {
  api,
  docs,
  person,
  Avatar,
  ErrorLine,
  Modal,
  time,
  type DocumentData,
  type User,
  type Row,
} from "./shared";

function Sharing({
  path,
  users,
  close,
}: {
  path: string;
  users: User[];
  close: () => void;
}) {
  const [notice, setNotice] = useState("");
  const [ids, setIds] = useState<string[]>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function change(id?: string, remove = false) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (id)
        await api(
          path + (remove ? "/" + id : ""),
          remove ? "DELETE" : "POST",
          remove ? undefined : { userId: id },
        );
      setIds(await api<string[]>(path));
      if (id) {
        const name = users.find((u) => u.id === id)?.name;
        setNotice(
          remove ? name + " no longer has access." : name + " can now edit.",
        );
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    change();
  }, []);
  return (
    <Modal heading="Share document" close={close}>
      <p role="status">
        {busy
          ? "Updating access…"
          : notice || "Editors can read and edit this document."}
      </p>
      {users.map((u) => (
        <div key={u.id} className="user">
          <Avatar user={u} />
          <span>
            {u.name}
            <em>{u.email}</em>
            {ids?.includes(u.id) && <strong className="role">Editor</strong>}
          </span>
          {u.id === person
            ? "Owner"
            : ids && (
                <button
                  className="secondary"
                  aria-label={
                    (ids.includes(u.id) ? "Revoke " : "Share with ") + u.name
                  }
                  disabled={busy}
                  onClick={() => change(u.id, ids.includes(u.id))}
                >
                  {ids.includes(u.id) ? "Revoke" : "Share"}
                </button>
              )}
        </div>
      ))}
      <ErrorLine error={error} />
      {error && <button onClick={() => change()}>Refresh access</button>}
    </Modal>
  );
}

export function Writer({
  doc,
  users,
  back,
}: {
  doc: DocumentData;
  users: User[];
  back: () => void;
}) {
  const mine = doc.owner_id === person,
    path = docs + "/" + doc.id;
  const [title, setTitle] = useState(doc.title),
    [sharing, setSharing] = useState(false);
  const [saved, setSaved] = useState(doc.updated_at),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  const version = useRef(doc.revision),
    changes = useRef(0),
    stored = useRef(0),
    writing = useRef(false);
  const [count, setCount] = useState(0);
  function dirty() {
    setCount(++changes.current);
    setError("");
  }
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
        strike: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        blockquote: false,
      }),
    ],
    content: doc.content,
    editorProps: {
      attributes: {
        "aria-label": "Document body",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    shouldRerenderOnTransaction: true,
    onUpdate: dirty,
  });
  const unsaved = count !== stored.current;
  async function save() {
    if (!editor || writing.current || !unsaved) return;
    if (!title.trim()) {
      setError("Enter a title before saving.");
      return;
    }
    const snapshot = changes.current;
    writing.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await api<Row>(path, "PATCH", {
        revision: version.current,
        content: editor.getJSON(),
        ...(mine ? { title } : {}),
      });
      version.current = result.revision;
      stored.current = snapshot;
      setSaved(result.updated_at);
      if (snapshot === changes.current) setTitle(result.title);
    } catch (e) {
      setError(
        "Unable to save. " +
          (e instanceof TypeError
            ? "Check your connection and retry."
            : (e as Error).message),
      );
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }
  useEffect(() => {
    if (!unsaved || saving || error) return;
    const timer = setTimeout(save, 1000);
    return () => clearTimeout(timer);
  }, [count, saving, error]);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (changes.current !== stored.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    }
    window.addEventListener("beforeunload", warn);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("keydown", shortcut);
    };
  });
  if (!editor) return null;
  const text = editor.getText();
  const shortcuts: Record<string, string> = {
    Undo: "Z",
    Redo: "Shift Z",
    Bold: "B",
    Italic: "I",
    Underline: "U",
  };
  const buttons = [
    [
      "Undo",
      Undo2,
      () => editor.chain().focus().undo().run(),
      undefined,
      !editor.can().undo(),
    ],
    [
      "Redo",
      Redo2,
      () => editor.chain().focus().redo().run(),
      undefined,
      !editor.can().redo(),
    ],
    [
      "Bold",
      Bold,
      () => editor.chain().focus().toggleBold().run(),
      editor.isActive("bold"),
    ],
    [
      "Italic",
      Italic,
      () => editor.chain().focus().toggleItalic().run(),
      editor.isActive("italic"),
    ],
    [
      "Underline",
      Underline,
      () => editor.chain().focus().toggleUnderline().run(),
      editor.isActive("underline"),
    ],
    [
      "Bulleted list",
      List,
      () => editor.chain().focus().toggleBulletList().run(),
      editor.isActive("bulletList"),
    ],
    [
      "Numbered list",
      ListOrdered,
      () => editor.chain().focus().toggleOrderedList().run(),
      editor.isActive("orderedList"),
    ],
    [
      "Clear formatting",
      RemoveFormatting,
      () => editor.chain().focus().unsetAllMarks().clearNodes().run(),
      undefined,
    ],
  ] as const;
  return (
    <main className="writer" aria-label="Document editor">
      <h1 className="sr-only">Document editor</h1>
      <header>
        <button
          title="Back to documents"
          disabled={saving}
          onClick={() => {
            if (!unsaved || confirm("Discard unsaved changes and return?"))
              back();
          }}
        >
          <ArrowLeft />
        </button>
        <div className="grow min-w-0">
          <input
            aria-label="Document title"
            maxLength={120}
            readOnly={!mine}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              dirty();
            }}
          />
          <em aria-live="polite">
            {saving
              ? "Saving…"
              : error
                ? "Unable to save"
                : unsaved
                  ? "Unsaved changes"
                  : "Saved"}{" "}
            · {unsaved && "Last saved "}
            {time(saved).toLocaleString()} ·{" "}
            {mine
              ? "Owner"
              : "Shared by " + users.find((u) => u.id === doc.owner_id)?.name}
          </em>
        </div>
        <button
          className="secondary"
          aria-label={error ? "Retry save" : "Save"}
          title={error ? "Retry save" : "Save (Ctrl/⌘ S)"}
          disabled={!unsaved || saving}
          onClick={save}
        >
          <Save />
          <span className={error ? "retry" : ""}>
            {error ? "Retry" : "Save"}
          </span>
        </button>
        {mine && (
          <button className="primary" onClick={() => setSharing(true)}>
            <UserPlus />
            Share
          </button>
        )}
      </header>
      <ErrorLine error={error} />
      <div className="toolbar" role="group" aria-label="Formatting">
        <select
          aria-label="Text style"
          value={editor.getAttributes("heading").level || 0}
          onChange={(e) => {
            const level = Number(e.target.value) as 1 | 2 | 3;
            const chain = editor.chain().focus();
            if (level) chain.setHeading({ level }).run();
            else chain.setParagraph().run();
          }}
        >
          {["Normal text", "Heading 1", "Heading 2", "Heading 3"].map(
            (n, i) => (
              <option key={n} value={i}>
                {n}
              </option>
            ),
          )}
        </select>
        {[buttons.slice(0, 2), buttons.slice(2, 5), buttons.slice(5)].map(
          (group) => (
            <div key={group[0][0]} className="tools">
              {group.map(([label, Icon, action, active, disabled]) => (
                <button
                  key={label}
                  title={
                    shortcuts[label]
                      ? label + " (Ctrl/⌘ " + shortcuts[label] + ")"
                      : label
                  }
                  aria-label={label}
                  aria-pressed={active}
                  disabled={disabled}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={action}
                >
                  <Icon />
                </button>
              ))}
            </div>
          ),
        )}
      </div>
      <EditorContent
        editor={editor}
        className={editor.isEmpty ? "paper blank" : "paper"}
      />
      <footer>
        {text.trim() ? text.trim().split(/\s+/).length : 0} words ·{" "}
        {text.length} characters
      </footer>
      {sharing && (
        <Sharing
          path={path + "/shares"}
          users={users}
          close={() => setSharing(false)}
        />
      )}
    </main>
  );
}
