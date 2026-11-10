# Glosario

Términos de negocio (en español, como en la UI y en los docs) y su nombre en el
código (en inglés). Usa siempre estos nombres; si falta alguno, añádelo aquí en
el mismo PR que lo introduce.

| Término | Código | Nota |
|---|---|---|
| Inmueble, piso | `Property` | |
| Alias | `alias` | Nombre corto del inmueble para listados |
| Tipo de vía | `streetType` | Campo de `Property`: calle, avenida, plaza... |
| Nombre de la vía | `streetName` | Campo de `Property` |
| Número | `streetNumber` | Campo de `Property`, texto ("12 bis", "s/n") |
| Portal | `block` | Campo de `Property` |
| Escalera | `staircase` | Campo de `Property` |
| Piso (planta) | `floor` | Campo de `Property` |
| Puerta | `door` | Campo de `Property`, puerta o letra |
| Código postal | `postalCode` | Campo de `Property`, 5 dígitos |
| Municipio | `municipality` | Campo de `Property` |
| Provincia | `province` | Campo de `Property` |
| Dirección extra | `addressExtra` | Campo de `Property`, texto libre |
| Registro de la propiedad | `landRegistry` | Campo de `Property` |
| Escritura | `deedUrl` | Enlace al documento (ADR-0005) |
| Referencia catastral | `cadastralReference` | Campo de `Property` |
| Notas | `notes` | Texto libre |
| Archivar, archivado | `archive` / `archivedAt` | Dejar de usar un inmueble sin borrarlo |
| Contrato de servicio | `ServiceContract` | Agua, luz, gas, TV, internet, seguro, comunidad u otro |
| Tipo de servicio | `ServiceType` | |
| Titular | `holder` | A nombre de quién está el contrato de servicio |
| Contacto | `Contact` | Agenda común del usuario |
| Nombre del contacto | `name` | Campo de `Contact`, persona o empresa |
| Rol u oficio | `role` | Campo de `Contact`: butanero, fontanero... |
| Teléfono | `phone` | Campo de `Contact` y de `Tenant`, texto libre |
| Email | `email` | Campo de `Contact` y de `Tenant` |
| Vínculo contacto-inmueble | `PropertyContact` | Relación N:M entre `Contact` y `Property` |
| Contacto del vínculo | `contactId` | Campo de `PropertyContact` |
| Inmueble del vínculo | `propertyId` | Campo de `PropertyContact` |
| Inquilino | `Tenant` | |
| Nombre del inquilino | `name` | Campo de `Tenant`, nombre y apellidos |
| DNI o NIE | `idNumber` | Campo de `Tenant` |
| Documento de identidad | `idDocumentUrl` | Enlace al DNI o NIE (ADR-0005) |
| Contrato de alquiler | `Lease` | |
| Inmueble del contrato | `propertyId` | Campo de `Lease` |
| Inquilino titular | `tenantId` | Campo de `Lease` |
| Fecha de inicio / fin | `startDate` / `endDate` | Campos de `Lease`, fechas sin hora |
| Renta base | `baseRent` | Campo de `Lease`, importe en EUR |
| Suministros repercutidos | `passThroughServiceTypes` | Campo de `Lease`: lista de `ServiceType` |
| Contrato firmado | `signedContractUrl` | Enlace al PDF (ADR-0005) |
| Vigente | `isActive` | Contrato con hoy dentro de su periodo (R-ALQ-13) |
| Movimiento | `Transaction` | Ingreso o gasto de un inmueble |
| Ingreso / gasto | `income` / `expense` | Valores de `Transaction.kind` |
| Categoría | `Category` | Hay una lista base y el usuario puede añadir las suyas |
| Cobro de alquiler | `RentCollection` | |
| Línea de cobro | `RentCollectionLine` | La renta base o un suministro repercutido |
| Repercutir | `passThrough` | Cobrar al inquilino un suministro que paga el propietario |
| Propietario (usuario dueño de los datos) | `owner` | La columna es `owner_id` |
| Usuario / admin | `user` / `admin` | Roles de Better Auth |
| Nombre del usuario | `name` | Campo de `user` |
| Email | `email` | Campo de `user`, único |
| Email verificado | `emailVerified` | Campo de `user` |
| Rol | `role` | Campo de `user`: `user` o `admin` |
| Bloquear, bloqueado | `ban` / `banned` | El admin impide el acceso sin borrar datos |
| Motivo del bloqueo | `banReason` | Campo de `user` |
| Fecha de alta | `createdAt` | Momento de creación de un registro |
| Eliminar la cuenta | `deleteAccount` | Borra la cuenta y todos sus datos |
| Exportar datos | `exportData` | Descarga de todos los datos del usuario (RGPD) |
