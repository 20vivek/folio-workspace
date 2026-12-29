import { useEffect, useState } from "react";
import { Link2 } from "lucide-react";
import {
  api,
  docs,
  person,
  Avatar,
  Modal,
  ErrorLine,
  type User,
  type Access,
} from "./shared";
type Grant = Exclude<Access, "private">;
type Permissions = {
  public_access: Access;
  grants: { user_id: string; permission: Grant }[];
};
export function Sharing({
  id,
  users,
  close,
  updated,
}: {
  id: string;
  users: User[];
  close: () => void;
  updated?: (value: Access) => void;
}) {
  const path = docs + "/" + id + "/shares";
  const [data, setData] = useState<Permissions>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [choices, setChoices] = useState<Record<string, Grant>>({});
  async function change(method = "GET", permission?: Access, userId?: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (method !== "GET")
        await api(
          path + (method === "DELETE" ? "/" + userId : ""),
          method,
          method === "DELETE" ? undefined : { permission, userId },
        );
      const next = await api<Permissions>(path);
      setData(next);
      updated?.(next.public_access);
      if (method !== "GET")
        setNotice(
          method === "DELETE"
            ? "Individual access removed."
            : "Access updated.",
        );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    change();
  }, []);
  const link = location.origin + location.pathname + "#public/" + id;
  return (
    <Modal heading="Share document" close={close}>
      {data && (
        <>
          <label className="accessLabel">
            General access
            <select
              disabled={busy}
              value={data.public_access}
              onChange={(e) => change("PATCH", e.target.value as Access)}
            >
              <option value="private">Private · Invited people only</option>
              <option value="viewer">Public · View only</option>
              <option value="editor">Public · Can edit</option>
            </select>
          </label>
          {data.public_access === "private" ? (
            <p>Only the owner and invited accounts can open this document.</p>
          ) : (
            <>
              <p>
                Anyone with the link can{" "}
                {data.public_access === "editor" ? "edit" : "view"} this
                document. It also appears in every demo account. Individual
                permissions can add access, but cannot restrict public access.
              </p>
              <button
                className="secondary copy"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    setNotice("Public link copied.");
                  } catch {
                    setError("Copy this address manually: " + link);
                  }
                }}
              >
                <Link2 />
                Copy public link
              </button>
            </>
          )}
          <h3 className="people">Individual access</h3>
          {users.map((u) => {
            const role = data.grants.find(
              (g) => g.user_id === u.id,
            )?.permission;
            const value = role || choices[u.id] || "viewer";
            return (
              <div className="grant" key={u.id}>
                <Avatar user={u} />
                <div>
                  {u.name}
                  <em>{u.email}</em>
                </div>
                {u.id === person ? (
                  <strong>Owner</strong>
                ) : (
                  <div className="grantOptions">
                    <select
                      aria-label={"Permission for " + u.name}
                      disabled={busy}
                      value={value}
                      onChange={(e) => {
                        const next = e.target.value as Grant;
                        if (role) change("PATCH", next, u.id);
                        else setChoices({ ...choices, [u.id]: next });
                      }}
                    >
                      <option value="viewer">View only</option>
                      <option value="editor">Can edit</option>
                    </select>
                    <button
                      disabled={busy}
                      className="secondary"
                      aria-label={(role ? "Revoke " : "Share with ") + u.name}
                      onClick={() =>
                        change(role ? "DELETE" : "POST", value, u.id)
                      }
                    >
                      {role ? "Revoke" : "Share"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          <p className="demoHint">
            Demo accounts are open to everyone. Use sample content only.
          </p>
        </>
      )}
      <p role="status">{busy ? "Updating access…" : notice}</p>
      <ErrorLine error={error} />
      {error && <button onClick={() => change()}>Refresh access</button>}
    </Modal>
  );
}
