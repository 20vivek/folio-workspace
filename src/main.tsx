import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  Files,
  UserRound,
  UsersRound,
  Search,
  FileText,
  Plus,
  Upload,
  PenLine,
  Trash2,
  LockKeyhole,
  Globe,
  ChevronsUpDown,
  Menu,
  ArrowDown,
  Clock3,
  Check,
  X,
} from "lucide-react";
import {
  api,
  docs,
  person,
  Avatar,
  initials,
  Modal,
  ErrorLine,
  time,
  type Row,
  type User,
  type DocumentData,
} from "./shared";
import { lazy, Suspense } from "react";
const Writer = lazy(() =>
  import("./Writer").then((m) => ({ default: m.Writer })),
);
import "./style.css";
import { Sharing } from "./Sharing";
const sections = ["All documents", "My documents", "Shared with me"];
const icons = [Files, UserRound, UsersRound];
function App() {
  const [users, setUsers] = useState<User[]>([]),
    [rows, setRows] = useState<Row[]>([]),
    [doc, setDoc] = useState<DocumentData>();
  const [filter, setFilter] = useState(0),
    [query, setQuery] = useState(""),
    [modal, setModal] = useState(""),
    [target, setTarget] = useState<Row>();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(true);
  const [selected, setSelected] = useState<string[]>([]),
    [pending, setPending] = useState<Row[]>([]),
    [notice, setNotice] = useState("");
  function confirmDelete(items: Row[]) {
    setPending(items);
    show(items.length === 1 ? "Delete document?" : "Delete documents?");
  }
  const me = users.find((u) => u.id === person);
  function show(name = "") {
    setError("");
    setModal(name);
  }
  async function run(task: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await task();
      show();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    setRows(await api<Row[]>(docs));
  }
  async function open(id: string) {
    const publicLink = id.startsWith("public/");
    const key = publicLink ? id.slice(7) : id;
    if (!/^[a-z0-9-]+$/i.test(key)) throw Error("Invalid document link.");
    const data = await api<DocumentData>(
      docs + "/" + key + (publicLink ? "?public=1" : ""),
    );
    data.publicLink = publicLink;
    setSelected([]);
    history.replaceState(null, "", "#" + id);
    setDoc(data);
  }
  useEffect(() => {
    run(async () => {
      setUsers(await api<User[]>("/users"));
      await refresh();
      if (location.hash) await open(location.hash.slice(1));
    });
  }, []);
  async function create(file?: File) {
    if (file) {
      if (!/\.txt$/i.test(file.name)) throw Error("Choose a .txt file.");
      if (!file.size || file.size > 1048576)
        throw Error("Choose a nonempty file up to 1 MB.");
    }
    const { id } = await api<{ id: string }>(
      docs + (file ? "/import?name=" + encodeURIComponent(file.name) : ""),
      "POST",
      file,
    );
    setFilter(0);
    setQuery("");
    await open(id);
  }
  if (doc)
    return (
      <Suspense fallback={<progress aria-label="Opening document" />}>
        <Writer
          doc={doc}
          users={users}
          back={() => {
            history.replaceState(null, "", location.pathname);
            setDoc(undefined);

            run(refresh);
          }}
        />
      </Suspense>
    );
  const list = rows.filter(
    (r) =>
      (!filter || (r.owner_id === person) === (filter === 1)) &&
      r.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const owned = list.filter((r) => r.owner_id === person);
  const picked = owned.filter((r) => selected.includes(r.id));
  const nav = (
    <>
      <div className="brand">
        <svg viewBox="0 0 32 32" width="32" aria-hidden>
          <path fill="#aaa5fc" d="M2 6h24v22H2z" />
          <path fill="#5247df" d="M6 5 30 1v22L6 28z" />
          <path stroke="white" strokeWidth="2.4" d="m12 12 12-2m-12 8 8-1.4" />
        </svg>
        Folio
      </div>
      <small>Workspace</small>
      {sections.map((label, i) => {
        const Icon = icons[i];
        return (
          <button
            key={label}
            aria-current={filter === i ? "page" : undefined}
            className={filter === i ? "active" : ""}
            onClick={() => {
              setSelected([]);
              setNotice("");
              setFilter(i);
              setQuery("");
              show();
            }}
          >
            <Icon />
            {label}
          </button>
        );
      })}
      {!!rows.length && (
        <>
          <small>Recently modified</small>
          {rows.slice(0, 4).map((r) => (
            <button
              key={r.id}
              disabled={busy}
              onClick={() => run(() => open(r.id))}
            >
              <FileText />
              <span className="truncate">{r.title}</span>
            </button>
          ))}
        </>
      )}
      {me && (
        <button className="account" onClick={() => show("Demo accounts")}>
          <Avatar user={me} />
          <span>
            {me.name}
            <em>Demo account</em>
          </span>
          <ChevronsUpDown className="ml-auto" />
        </button>
      )}
    </>
  );
  return (
    <div className="layout">
      <aside>{nav}</aside>
      <main>
        <header>
          <button
            className="mobile"
            aria-label="Navigation"
            onClick={() => show("Navigation")}
          >
            <Menu />
          </button>
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Search documents"
              placeholder="Search documents"
              value={query}
              onChange={(e) => {
                setSelected([]);
                setNotice("");
                setQuery(e.target.value);
              }}
            />
          </label>
          {me && (
            <button
              className="mobile"
              aria-label={initials(me) + " · Demo accounts, " + me.name}
              title={me.name}
              onClick={() => show("Demo accounts")}
            >
              <Avatar user={me} />
            </button>
          )}
        </header>
        <section className="workspace">
          <div className="actions">
            <h1>{sections[filter]}</h1>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => show("Import document")}
            >
              <Upload />
              Import
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => run(() => create())}
            >
              <Plus />
              New document
            </button>
          </div>
          {!modal && error && (
            <>
              <ErrorLine error={error} />
              <button
                onClick={() => {
                  location.hash = "";
                  location.reload();
                }}
              >
                Reload workspace
              </button>
            </>
          )}
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          {!!owned.length && (
            <div className="bulk">
              <label>
                <input
                  type="checkbox"
                  aria-label="Select all my visible documents"
                  disabled={busy}
                  checked={picked.length === owned.length}
                  ref={(el) => {
                    if (el)
                      el.indeterminate =
                        picked.length > 0 && picked.length < owned.length;
                  }}
                  onChange={(e) =>
                    setSelected(e.target.checked ? owned.map((d) => d.id) : [])
                  }
                />
                {picked.length
                  ? picked.length + " selected"
                  : "Select my documents"}
              </label>
              {!!picked.length && (
                <button
                  disabled={busy}
                  className="danger"
                  onClick={() => confirmDelete(picked)}
                >
                  <Trash2 />
                  Delete selected
                </button>
              )}
            </div>
          )}
          {busy && <progress aria-label="Loading" />}
          {list.length ? (
            <div className="list" role="table" aria-label={sections[filter]}>
              <div className="row labels" role="row">
                <span role="columnheader">Document name</span>
                <span role="columnheader">Owner</span>
                <span role="columnheader">Access</span>
                <span
                  role="columnheader"
                  aria-sort="descending"
                  className="flex gap-1"
                >
                  Last modified <ArrowDown />
                </span>
                <span role="columnheader" className="sr-only">
                  Actions
                </span>
              </div>
              {list.map((r) => {
                const owner = users.find((u) => u.id === r.owner_id)!,
                  mine = r.owner_id === person;
                return (
                  <div
                    className="row"
                    role="row"
                    key={r.id}
                    data-selected={selected.includes(r.id)}
                  >
                    <div role="cell" className="nameCell">
                      {mine && (
                        <input
                          type="checkbox"
                          aria-label={"Select " + r.title}
                          disabled={busy}
                          checked={selected.includes(r.id)}
                          onChange={(e) =>
                            setSelected(
                              e.target.checked
                                ? [...selected, r.id]
                                : selected.filter((id) => id !== r.id),
                            )
                          }
                        />
                      )}
                      <button
                        className="filename"
                        title={r.title}
                        disabled={busy}
                        onClick={() => run(() => open(r.id))}
                      >
                        <FileText />
                        <span className="truncate">{r.title}</span>
                      </button>
                    </div>
                    <span role="cell" className="flex items-center gap-2">
                      <Avatar user={owner} />
                      {owner.name}
                    </span>
                    <span role="cell">
                      {mine ? (
                        <button
                          className="accessBtn"
                          title="Manage access"
                          onClick={() => {
                            setTarget(r);
                            show("Manage access");
                          }}
                        >
                          {r.public_access === "private" ? (
                            <LockKeyhole />
                          ) : (
                            <Globe />
                          )}
                          {r.public_access === "private"
                            ? "Private"
                            : r.public_access === "viewer"
                              ? "Public view"
                              : "Public edit"}
                          <span className="sr-only">
                            {" "}
                            Manage access for {r.title}
                          </span>
                        </button>
                      ) : r.role === "viewer" ? (
                        "View only"
                      ) : (
                        "Can edit"
                      )}
                    </span>
                    <time
                      role="cell"
                      dateTime={time(r.updated_at).toISOString()}
                      title={time(r.updated_at).toLocaleString()}
                    >
                      {time(r.updated_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </time>
                    <div className="renameCell" role="cell">
                      {mine && (
                        <button
                          aria-label={"Rename " + r.title}
                          title="Rename"
                          onClick={() => {
                            setTarget(r);
                            show("Rename document");
                          }}
                        >
                          <PenLine />
                        </button>
                      )}
                      {mine && (
                        <button
                          disabled={busy}
                          className="remove"
                          aria-label={"Delete " + r.title}
                          title="Delete document"
                          onClick={() => confirmDelete([r])}
                        >
                          <Trash2 />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            !busy &&
            !error && (
              <div className="empty">
                <Files />
                <h2>
                  {query
                    ? "No matching documents"
                    : filter === 2
                      ? "Nothing shared yet"
                      : "Your first document starts here"}
                </h2>
                <p>
                  {query
                    ? "Try a different title."
                    : filter === 2
                      ? "Documents others share with you will appear here."
                      : "Start with a blank page or import a UTF-8 text file up to 1 MB."}
                </p>
                <button
                  className="secondary"
                  onClick={() =>
                    query
                      ? setQuery("")
                      : filter === 2
                        ? show("Demo accounts")
                        : run(() => create())
                  }
                >
                  {query ? (
                    <>
                      <X />
                      Clear search
                    </>
                  ) : filter === 2 ? (
                    "Switch account"
                  ) : (
                    <>
                      <Plus />
                      Create a document
                    </>
                  )}
                </button>
              </div>
            )
          )}
          {!!list.length && (
            <footer>
              <Clock3 />
              Most recent first · {list.length}{" "}
              {list.length === 1 ? "document" : "documents"}
            </footer>
          )}
        </section>
      </main>
      {modal === "Manage access" && target ? (
        <Sharing
          id={target.id}
          users={users}
          close={() => show()}
          updated={(access) =>
            setRows((prev) =>
              prev.map((r) =>
                r.id === target.id ? { ...r, public_access: access } : r,
              ),
            )
          }
        />
      ) : (
        modal && (
          <Modal key={modal} heading={modal} close={() => show()}>
            {modal.startsWith("Delete ") && (
              <>
                <p>
                  This permanently deletes{" "}
                  {pending.length === 1
                    ? "this document"
                    : pending.length + " documents"}{" "}
                  for everyone with access. This cannot be undone.
                </p>
                <ul className="deleting">
                  {pending.map((r) => (
                    <li key={r.id}>
                      {r.title}
                      <em>Modified {time(r.updated_at).toLocaleString()}</em>
                    </li>
                  ))}
                </ul>
                <div className="confirmActions">
                  <button disabled={busy} onClick={() => show()}>
                    Cancel
                  </button>
                  <button
                    disabled={busy}
                    className="danger"
                    onClick={() =>
                      run(async () => {
                        await api(docs, "DELETE", {
                          documents: pending.map(({ id, revision }) => ({
                            id,
                            revision,
                          })),
                        });
                        const removed = new Set(pending.map((r) => r.id));
                        setRows((prev) =>
                          prev.filter((r) => !removed.has(r.id)),
                        );
                        setSelected([]);
                        setNotice(
                          pending.length === 1
                            ? "Document deleted."
                            : pending.length + " documents deleted.",
                        );
                      })
                    }
                  >
                    {busy ? "Deleting…" : "Delete permanently"}
                  </button>
                </div>
              </>
            )}
            {modal === "Navigation" && <nav>{nav}</nav>}
            {modal === "Demo accounts" &&
              users.map((u) => (
                <button
                  className="user"
                  aria-pressed={u.id === person}
                  key={u.id}
                  onClick={() => {
                    sessionStorage.setItem("user", u.id);
                    location.replace(location.pathname);
                    location.reload();
                  }}
                >
                  <Avatar user={u} />
                  <span>
                    {u.name}
                    <em>{u.email}</em>
                  </span>
                  {u.id === person && <Check />}
                </button>
              ))}
            {modal === "Import document" && (
              <label>
                UTF-8 .txt file · up to 1 MB
                <input
                  className="field"
                  type="file"
                  accept=".txt"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) run(() => create(f));
                    e.target.value = "";
                  }}
                />
              </label>
            )}
            {modal === "Rename document" && target && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const title = new FormData(e.currentTarget).get("title");
                  run(async () => {
                    await api(docs + "/" + target.id, "PATCH", {
                      revision: target.revision,
                      title,
                    });
                    await refresh();
                  });
                }}
              >
                <input
                  autoFocus
                  className="field"
                  name="title"
                  aria-label="New title"
                  maxLength={120}
                  defaultValue={target.title}
                />
                <button className="primary" disabled={busy}>
                  Rename
                </button>
              </form>
            )}
            <ErrorLine error={error} />
          </Modal>
        )
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
