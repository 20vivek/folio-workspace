import { useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import type { JSONContent } from "@tiptap/react";
export type User = { id: string; name: string; email: string };
export type Access = "private" | "viewer" | "editor";
export type Row = {
  public_access: Access;
  role: "owner" | "editor" | "viewer";
  publicLink?: boolean;
  id: string;
  owner_id: string;
  title: string;
  revision: number;
  updated_at: string;
};
export type DocumentData = Row & { content: JSONContent };
export const person = sessionStorage.getItem("user") || "alex";
export const docs = "/documents";
export const time = (value: string) => new Date(value.replace(" ", "T") + "Z");
export async function api<T = void>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const result = await fetch("/api" + path, {
    headers: { "X-Demo-User": person },
    method,
    body: body instanceof File ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (result.status === 204) return undefined as T;
  const data = await result.json();
  if (!result.ok)
    throw Error((data as { error: string }).error || "Please try again.");
  return data as T;
}
export function initials(user: User) {
  return user.name
    .split(" ")
    .map((n) => n[0])
    .join("");
}
export function Avatar({ user }: { user: User }) {
  return (
    <span aria-hidden="true" className={"avatar " + user.id}>
      {initials(user)}
    </span>
  );
}
export function Modal({
  heading,
  close,
  children,
}: {
  heading: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>('input[name="title"]')?.select();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={heading} onCancel={close}>
      <div className="flex justify-between items-center mb-5">
        <h2>{heading}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function ErrorLine({ error }: { error: string }) {
  return error ? <p role="alert">{error}</p> : null;
}
