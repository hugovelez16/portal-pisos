# Documentación

No hace falta leerlo todo. Busca tu tarea en la tabla y lee solo lo que indica.
Las reglas generales están en [../AGENTS.md](../AGENTS.md).

| Carpeta o fichero | Contenido | Cuándo leerlo |
|---|---|---|
| [producto/vision.md](producto/vision.md) | Qué es, qué entra en v1 y qué no | Para entender el producto o decidir el alcance |
| [producto/glosario.md](producto/glosario.md) | Término de negocio y su nombre en código | Siempre que nombres algo en código o en docs |
| [producto/2026-11-14-modulos-y-recibos-design.md](producto/2026-11-14-modulos-y-recibos-design.md) | Diseño del sistema de módulos y del módulo Recibos | Tareas de módulos o de recibos |
| [dominio/](dominio/) | Entidades, reglas con ID y casos límite | Tareas de dominio, diseño o código de una entidad. Solo el fichero de esa entidad. Registro, login y verificación del email: [dominio/acceso.md](dominio/acceso.md). Eliminación y exportación de la cuenta: [dominio/cuenta-datos.md](dominio/cuenta-datos.md) |
| [dominio/alquiler-estancias.md](dominio/alquiler-estancias.md) y [dominio/movimiento-vinculos.md](dominio/movimiento-vinculos.md) | Reglas `R-EST` (estancias de precio total y cobros parciales) y `R-MOV-42` a `R-MOV-47` (vínculo al crear y gastos repercutidos) | Tareas de #248, #249 y #250 |
| [dominio/modulo.md](dominio/modulo.md) y [dominio/recibo.md](dominio/recibo.md) | Reglas `R-MOD` del sistema de módulos y `R-RCB` del módulo Recibos | Tareas de módulos o de recibos |
| [decisiones/](decisiones/) | ADRs: el porqué de cada decisión | Si dudas de una decisión o vas a cambiarla |
| [arquitectura/capas.md](arquitectura/capas.md) | Capas del código y reglas de dependencia | Tareas de código (desde F3) |
| [arquitectura/infra.md](arquitectura/infra.md) | Red, stacks de Komodo y backups | Tareas de infra o despliegue |
| [flujo/git.md](flujo/git.md) | Ramas, commits, PR, merge, versionado y protección local | Antes de tu primer commit o PR |
| [flujo/issues.md](flujo/issues.md) | Plantillas, labels, Project y criterio de "listo" | Al crear o refinar issues |
| [flujo/despliegue-komodo.md](flujo/despliegue-komodo.md) | Alta del stack de dev en Komodo, NPM y secretos de GitHub, con las diferencias para prod | Al desplegar o al configurar un stack |
| [flujo/orca.md](flujo/orca.md) | Ciclo con Orca y sin Orca, con los comandos | Al lanzar o limpiar un worktree |
| [diseno/README.md](diseno/README.md) | Prototipos HTML, tokens y pantallas | Tareas de diseño o de frontend |
| [seguridad/revision-2026-11.md](seguridad/revision-2026-11.md) | Revisión de seguridad: hallazgos, estado y pasos para hacer público el repo | Tareas de seguridad o antes de cambiar la visibilidad del repo |
| [historico/](historico/) | Spec y plan de F0, ya ejecutados | Solo para saber cómo se montó el proyecto |
| [preguntas-abiertas.md](preguntas-abiertas.md) | Lo que sigue sin decidir | Antes de preguntar algo al usuario |
