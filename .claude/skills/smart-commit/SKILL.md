---
name: smart-commit
description: Audita el estado de git, propone commits atómicos en español (Conventional Commits) y los ejecuta solo tras la confirmación del usuario. Usar con "/smart-commit".
disable-model-invocation: true
---

# smart-commit

Las reglas de formato están en `docs/flujo/git.md` y en AGENTS.md, regla 3.

## 1. Inspección (solo lectura)

```bash
git branch --show-current
git status -s
git diff
git diff --cached
```

Si la rama es `main` o `develop`, para y avisa: se trabaja en
`<tipo>/<n>-<descripcion>` (AGENTS.md regla 2).

## 2. Análisis

1. **Basura.** Busca temporales, builds, logs, cachés y ficheros `.env*`. No
   los incluyas: propón borrarlos o añadirlos a `.gitignore`. Si aparece un
   `.env` sin ignorar, avisa del riesgo de que se suba un secreto.
2. **Commits atómicos.** Agrupa los cambios por responsabilidad: una
   funcionalidad, un fix o unos docs por commit.
3. **Mensaje.** `<tipo>(<ámbito>): <resumen en imperativo y minúscula>`, en
   español y sin punto final, emojis ni número de versión. Sin líneas `Co-Authored-By` ni pies de atribución ("Generated with Claude Code" o similares)
   (AGENTS.md regla 3).

## 3. Propuesta (espera confirmación)

No ejecutes `git add`, `git commit` ni `rm` todavía. Muestra la propuesta así:

```text
Limpieza:
- [ ] <fichero>: <motivo>

Commit 1: feat(inmuebles): añade alta de inmueble
  - src/...
  - tests/...

Commit 2: docs(dominio): documenta reglas de inmueble
  - docs/dominio/inmueble.md
```

Pregunta: "¿Procedo con esta estructura?"

## 4. Ejecución (solo con OK explícito)

1. Haz la limpieza acordada.
2. Para cada commit: `git add <ficheros concretos>` y después
   `git commit -m "<mensaje>"`. Nunca `git add -A` si hay ficheros ajenos al
   cambio.
3. Muestra `git log --oneline -n <k>` y `git status -s`.
