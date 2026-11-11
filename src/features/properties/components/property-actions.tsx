"use client";

import { useActionState } from "react";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  archivePropertyAction,
  deletePropertyAction,
  unarchivePropertyAction,
  type PropertyFormState,
} from "../actions";

type Props = { id: string; alias: string; archived: boolean };

export function PropertyActions({ id, alias, archived }: Props) {
  const [archiveState, archive, archiving] = useActionState<PropertyFormState>(archivePropertyAction.bind(null, id), null);
  const [unarchiveState, unarchive, unarchiving] = useActionState<PropertyFormState>(
    unarchivePropertyAction.bind(null, id),
    null,
  );
  const [deleteState, remove, deleting] = useActionState<PropertyFormState>(deletePropertyAction.bind(null, id), null);
  const message = archiveState?.message ?? unarchiveState?.message ?? deleteState?.message;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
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
              // R-INM-12, R-INM-13: archivar no borra nada; se pide confirmacion igualmente.
              if (!window.confirm(`¿Archivar ${alias}? Pasa a Archivados y queda en solo lectura.`)) event.preventDefault();
            }}
          >
            <Button type="submit" variant="outline" size="sm" disabled={archiving}>
              <Archive /> Archivar
            </Button>
          </form>
        )}
        <form
          action={remove}
          onSubmit={(event) => {
            if (!window.confirm(`¿Borrar ${alias}? No se puede deshacer.`)) event.preventDefault();
          }}
        >
          <Button type="submit" variant="outline" size="sm" disabled={deleting}>
            <Trash2 /> Borrar
          </Button>
        </form>
      </div>
      {message ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}
