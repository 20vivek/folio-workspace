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
  const me = users.find((u) => u.id === person);
  function show(name = "") {
    setError("");
    setModal(name);
  }
  async function run(task: () => Promise<void>) {
    setBusy(true);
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
    const data = await api<DocumentData>(docs + "/" + id);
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
              onChange={(e) => setQuery(e.target.value)}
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
                  <div className="row" role="row" key={r.id}>
                    <div role="cell" className="nameCell">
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
                    <span role="cell">{mine ? "Owner" : "Shared editor"}</span>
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
      {modal && (
        <Modal key={modal} heading={modal} close={() => show()}>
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
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
