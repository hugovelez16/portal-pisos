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
| Tipo de servicio | `ServiceType` | Campo `serviceType`: `water`, `electricity`, `gas`, `tv`, `internet`, `insurance`, `community`, `other` |
| Titular | `holder` | A nombre de quién está el contrato de servicio: `owner`, `tenant` u `other` |
| Proveedor | `provider` | Compañía, aseguradora o administrador de un contrato de servicio |
| Número de contrato o póliza | `contractNumber` | Campo de `ServiceContract` |
| Persona, teléfono y email de contacto | `contactName` / `contactPhone` / `contactEmail` | Campos de `ServiceContract` |
| Importe de referencia | `referenceAmount` | Importe orientativo en EUR; no crea movimientos |
| Periodicidad | `periodicity` | `monthly`, `bimonthly`, `quarterly`, `semiannual`, `annual` |
| Fecha de alta / de baja | `startDate` / `endDate` | Vigencia de un contrato |
| Dar de baja | `endDate` | Poner la fecha de fin de un contrato de servicio sin borrarlo |
| Vigente | — | Contrato sin `endDate` o con `endDate` de hoy o posterior |
| Documento del contrato | `documentUrl` | Enlace al contrato o póliza (ADR-0005) |
| Contacto | `Contact` | Agenda común del usuario |
| Nombre del contacto | `name` | Campo de `Contact`, persona o empresa |
| Rol u oficio | `role` | Campo de `Contact`: butanero, fontanero... |
| Teléfono | `phone` | Campo de `Contact` y de `Tenant`, texto libre |
| Email | `email` | Campo de `Contact` y de `Tenant` |
| Vínculo contacto-inmueble | `PropertyContact` | Relación N:M entre `Contact` y `Property` |
| Contacto del vínculo | `contactId` | Campo de `PropertyContact` |
| Inmueble (referencia) | `propertyId` | Referencia a `Property` en `ServiceContract`, `PropertyContact` y `Transaction` |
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
| Tipo de movimiento | `kind` | Campo de `Transaction`: ingreso o gasto |
| Fecha | `date` | Campo de `Transaction`, sin hora |
| Importe | `amount` | En EUR, mayor que 0; en `Transaction` y `RentCollectionLine` |
| Justificante | `receiptUrl` | Enlace al documento (ADR-0005) |
| Duplicar | `duplicate` | Crear un movimiento nuevo copiando otro |
| Neto | `net` | Ingresos menos gastos de un inmueble en un periodo |
| Categoría | `Category` | Hay una lista base y el usuario puede añadir las suyas |
| Código de categoría | `code` | Campo de `Category`, solo en las de la lista base |
| Cobro de alquiler | `RentCollection` | |
| Línea de cobro | `RentCollectionLine` | La renta base o un suministro repercutido |
| Tipo de línea | `lineType` | Campo de `RentCollectionLine`: `baseRent` o `passThrough` |
| Renta base | `baseRent` | Línea de cobro con la renta del contrato |
| Gasto de origen | `sourceExpenseId` | Gasto (factura) del que sale una línea repercutida |
| Tipo de servicio (campo) | `serviceType` | Campo de `RentCollectionLine` con un valor de `ServiceType` |
| Contrato de servicio enlazado | `serviceContractId` | Referencia a `ServiceContract` |
| Contrato de alquiler enlazado | `leaseId` | Referencia a `Lease` |
| Categoría del movimiento | `categoryId` | Referencia a `Category` |
| Cobro de la línea | `transactionId` | Referencia de `RentCollectionLine` a su `Transaction` |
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
