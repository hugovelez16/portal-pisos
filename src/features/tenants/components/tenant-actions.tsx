"use client";

import { Archive, ArchiveRestore } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { archiveTenantAction, unarchiveTenantAction, type TenantFormState } from "../actions";

export function TenantActions({ id, name, archived }: { id: string; name: string; archived: boolean }) {
  const [archiveState, archive, archiving] = useActionState<TenantFormState>(archiveTenantAction.bind(null, id), null);
  const [unarchiveState, unarchive, unarchiving] = useActionState<TenantFormState>(unarchiveTenantAction.bind(null, id), null);
  const message = archiveState?.message ?? unarchiveState?.message;

  return (
    <div className="flex flex-col gap-2">
      {archived ? (
        <form action={unarchive}>
          <Button type="submit" variant="outline" size="sm" disabled={unarchiving}>
            <ArchiveRestore /> Desarchivar
          </Button>
        </form>
      ) : (
        <form
          action={archive}
          onSubmit={(event) => {
            // R-ALQ-28: archivar conserva sus contratos.
            if (!window.confirm(`¿Archivar a ${name}? Conserva sus contratos pero ya no se podrá elegir como titular.`)) {
              event.preventDefault();
            }
          }}
        >
          <Button type="submit" variant="outline" size="sm" disabled={archiving}>
            <Archive /> Archivar
          </Button>
        </form>
      )}
      {message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}
