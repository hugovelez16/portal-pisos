# Glosario

Términos de negocio (en español, como en la UI y en los docs) y su nombre en el
código (en inglés). Usa siempre estos nombres; si falta alguno, añádelo aquí en
el mismo PR que lo introduce.

| Término | Código | Nota |
|---|---|---|
| Inmueble, piso | `Property` | |
| Dirección | `address` | Campo de `Property` |
| Registro de la propiedad | `landRegistry` | Campo de `Property` |
| Escritura | `deedUrl` | Enlace al documento (ADR-0005) |
| Referencia catastral | `cadastralReference` | Campo de `Property` |
| Notas | `notes` | Texto libre |
| Archivar, archivado | `archive` / `archivedAt` | Dejar de usar un inmueble sin borrarlo |
| Contrato de servicio | `ServiceContract` | Agua, luz, gas, TV, internet, seguro, comunidad u otro |
| Tipo de servicio | `ServiceType` | |
| Titular | `holder` | A nombre de quién está el contrato de servicio |
| Contacto | `Contact` | Agenda común del usuario |
| Inquilino | `Tenant` | |
| Contrato de alquiler | `Lease` | |
| Movimiento | `Transaction` | Ingreso o gasto de un inmueble |
| Ingreso / gasto | `income` / `expense` | Valores de `Transaction.kind` |
| Categoría | `Category` | Hay una lista base y el usuario puede añadir las suyas |
| Cobro de alquiler | `RentCollection` | |
| Línea de cobro | `RentCollectionLine` | La renta base o un suministro repercutido |
| Repercutir | `passThrough` | Cobrar al inquilino un suministro que paga el propietario |
| Propietario (usuario dueño de los datos) | `owner` | La columna es `owner_id` |
| Usuario / admin | `user` / `admin` | Roles de Better Auth |
