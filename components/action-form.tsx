"use client";
import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/app/actions";
import { LoaderCircle } from "lucide-react";
export function ActionForm({
  action,
  children,
  label,
  className = "",
  confirm,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children?: ReactNode;
  label: string;
  className?: string;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {children}
      {state.error && (
        <p role="alert" className="notice error">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="notice success">
          {state.success}
        </p>
      )}
      <button className="button primary" disabled={pending}>
        {pending && <LoaderCircle className="spin" size={16} />}{" "}
        {pending ? "Working…" : label}
      </button>
    </form>
  );
}
