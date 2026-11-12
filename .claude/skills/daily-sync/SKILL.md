---
name: daily-sync
description: Sincroniza el checkout principal con origin - fetch con prune, informe de ramas y worktrees, y fast-forward de develop y main. Nunca hace merge, rebase ni borra nada sin confirmación. Usar con "/daily-sync".
disable-model-invocation: true
---

# daily-sync

## 1. Fetch

```bash
git fetch --all --prune
```

## 2. Informe (solo lectura)

```bash
git branch --show-current
git status -s
git worktree list
git branch -vv
git for-each-ref --format='%(refname:short) %(upstream:track)' refs/heads
```

Presenta una tabla con:

- cada rama local, si va por delante o por detrás de su remota y si su remota
  ya no existe (`[gone]`);
- cada worktree y su rama.

Una rama `[gone]` normalmente es una issue cuyo PR ya se fusionó con squash:
candidata a limpiar.

## 3. Actualizar develop y main

Para cada una de las dos ramas:

- Si es la rama actual y no hay cambios sin commit:
  `git pull --ff-only origin <rama>`.
- Si no es la rama actual: `git fetch origin <rama>:<rama>`. Solo hace
  fast-forward.
- Si el fast-forward falla, para y avisa. No hagas merge ni rebase.

## 4. Limpieza (solo con confirmación)

Para las ramas `[gone]` y los worktrees de issues cerradas:

1. Comprueba que el PR está fusionado:
   `gh pr list --repo hugovelez16/portal-pisos --state merged --head <rama>`.
2. Propón la lista y espera el OK.
3. Con el OK:
   - Si el worktree lo creó Orca, archívalo desde Orca.
   - Si no, ejecuta `git worktree remove <ruta>` y después
     `git branch -D <rama>`. `-D` hace falta porque el squash merge deja la
     rama sin fusionar a ojos de git.

## 5. Informe

Devuelve qué ramas se actualizaron, cuáles se limpiaron y cuáles quedan
pendientes.
