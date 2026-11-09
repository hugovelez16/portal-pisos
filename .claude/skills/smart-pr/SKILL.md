---
name: smart-pr
description: Sube la rama actual (push seguro con -u, nunca --force) y abre un PR a develop con la plantilla del repo, Closes #n y la entrada de CHANGELOG. Pide confirmación antes del push. Usar con "/smart-pr".
disable-model-invocation: true
---

# smart-pr

Las reglas están en `docs/flujo/git.md` y en AGENTS.md, reglas 4 y 5.

## 1. Comprobaciones (solo lectura)

```bash
git branch --show-current
git status -s
git fetch origin
git log --oneline origin/develop..HEAD
git diff --stat origin/develop...HEAD
```

Para en cualquiera de estos casos:

- La rama es `main` o `develop`.
- Hay cambios sin commit. Sugiere `/smart-commit`.
- No hay commits por delante de `origin/develop`.

Saca el número de issue del nombre de la rama (`<tipo>/<n>-...`). Si no lo
tiene, pregúntalo.

## 2. CHANGELOG

Si el diff no toca `CHANGELOG.md`, propón la línea para `## [Unreleased]`, con
`(#<n>)` al final. Haz el commit con el formato de `/smart-commit` cuando el
usuario confirme.

## 3. Propuesta (espera confirmación)

Muestra:

- la rama y el número de commits;
- el título del PR: `<tipo>(<ámbito>): <descripción>`, sacado de los commits;
- el cuerpo, sin pies de atribución (AGENTS.md regla 3), con las secciones de
  `.github/pull_request_template.md`, incluido
  `Closes #<n>`. La verificación lleva comandos y resultados reales de esta
  sesión; si no los hay, escribe "sin verificar" y avisa.

Pregunta: "¿Hago push y abro el PR?"

## 4. Ejecución (solo con OK explícito)

```bash
git push -u origin <rama>
gh pr create --repo hugovelez16/portal-pisos --base develop \
  --title "<título>" --body-file <fichero del scratchpad>
scripts/project-estado.sh <n> "En revisión"
```

- Nunca uses `--force`, `-f` ni `--force-with-lease`. Los hooks lo bloquean.
- Si el push se rechaza porque la rama remota ha avanzado:
  1. No fuerces nada.
  2. Ejecuta `git pull --rebase origin <rama>`.
  3. Si hay conflictos, para y avisa.

## 5. Informe

Devuelve la URL del PR y el estado de `gh pr checks <pr>`.
