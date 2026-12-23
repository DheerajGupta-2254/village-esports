"use client";
import { Trash2 } from "lucide-react";
export function DeleteButton({ action }: { action: () => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Delete this tournament and all its registrations and results?",
          )
        )
          event.preventDefault();
      }}
    >
      <button className="button danger">
        <Trash2 size={15} /> Delete
      </button>
    </form>
  );
}
