---
name: issue-triage
description: Revisa el backlog de portal-pisos, completa las issues incompletas y propone pasarlas a "Listo para agente". Usar cuando el usuario pregunte qué hay pendiente, pida revisar el backlog, hacer triaje o elegir la siguiente issue.
disable-model-invocation: true
---

# issue-triage

Mantiene el backlog útil: las issues en "Listo para agente" tienen que estarlo
de verdad. La referencia es `docs/flujo/issues.md`.

## Reglas

- Propones; el usuario decide. Solo cambias el estado o cierras issues con su
  confirmación, o si lo ha pedido en ese mismo mensaje.
- Si cierras una issue (duplicada, obsoleta o descartada), deja siempre un
  comentario con el motivo.
- No cambies el alcance de una issue sin preguntar.

## Flujo

### 1. Resumen

```bash
gh issue list --repo hugovelez16/portal-pisos --state open --limit 200 \
  --json number,title,labels,milestone,updatedAt
gh project item-list <num> --owner hugovelez16 --format json --limit 200
```

El `<num>` del Project se obtiene con
`gh project list --owner hugovelez16 --format json` (título `portal-pisos`).

Presenta una tabla por `Estado` y, dentro de cada estado, por prioridad:

| # | Título | Estado | Prioridad | Áreas | Milestone |

Señala:

- issues sin `tipo/*` o sin `prioridad/*`;
- issues en "En curso" sin actividad en 7 días;
- issues en "En revisión" cuyo PR ya está cerrado;
- posibles duplicados.

### 2. Triaje

Para cada issue en Backlog que el usuario quiera preparar:

1. Comprueba los 4 criterios de "listo" de `docs/flujo/issues.md`.
2. Si falta información que puedes sacar del repo (rutas, IDs de reglas,
   comandos de verificación), complétala con
   `gh issue edit <n> --body-file <fichero>`. Respeta las secciones de la
   plantilla.
3. Si falta una decisión del usuario, comenta en la issue con
   `gh issue comment` y apúntalo en la tabla final.
4. Propón el estado de destino. Con el OK del usuario:
   `scripts/project-estado.sh <n> "Listo para agente"`.

### 3. Siguiente trabajo

Si el usuario pregunta qué hacer a continuación:

- Propón issues en "Listo para agente", ordenadas por prioridad.
- Indica cuáles se pueden lanzar en paralelo, porque no tocan los mismos
  ficheros.
- Cada una se lanza con `/issue-start <n>`.
