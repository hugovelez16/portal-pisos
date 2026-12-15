# Glosario

Términos de negocio (en español, como en la UI y en los docs) y su nombre en el
código (en inglés). Usa siempre estos nombres; si falta alguno, añádelo aquí en
el mismo PR que lo introduce.

| Término | Código | Nota |
|---|---|---|
| Inmueble, piso | `Property` | |
| Alias | `alias` | Nombre corto del inmueble para listados |
| Tipo de vía | `streetType` | Campo de `Property`: uno de una lista cerrada (calle, avenida, plaza...) o "Otro" con texto propio (R-INM-28) |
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
| Enlace con nombre | `links` | Lista de `{ name, url }` de un inmueble, contrato, inquilino o movimiento (R-ENL-01) |
| Referencia catastral | `cadastralReference` | Campo de `Property` |
| Notas | `notes` | Texto libre |
| Archivar, archivado | `archive` / `archivedAt` | Dejar de usar sin borrar: `Property`, `Tenant`, y `Category` y `ContactRole` propias |
| Nombre | `name` | Campo de `Contact` (persona o empresa), `Tenant` (nombre y apellidos), `user`, `Category` y `ContactRole` |
| Teléfono | `phone` | Campo de `Contact` y de `Tenant`: dígitos, espacios y `+` inicial |
| Email | `email` | Campo de `Contact`, `Tenant` y `user` (único en `user`), en minúsculas |
| Inmueble (referencia) | `propertyId` | Referencia a `Property` en `ServiceContract`, `PropertyContact`, `Lease` y `Transaction` |
| Inquilino (referencia) | `tenantId` | Referencia a `Tenant`: titular de un `Lease` o de un `ServiceContract` con `holder` = `tenant` |
| Contacto (referencia) | `contactId` | Referencia a `Contact` en `PropertyContact` y `ServiceContract` |
| Retirados | `contactName` / `contactPhone` / `contactEmail` | Ya no existen en `ServiceContract`: los sustituye `contactId` (#50) |
| Fecha de inicio (alta) / fin (baja) | `startDate` / `endDate` | Vigencia de `ServiceContract` y `Lease`, fechas sin hora |
| Vigente | `isActive` | Contrato en vigor: servicio según R-SRV-16, alquiler según R-ALQ-13 |
| Contrato de servicio | `ServiceContract` | Agua, luz, gas, TV, internet, seguro, comunidad, IBI u otro |
| Tipo de servicio | `ServiceType` / `serviceType` | `water`, `electricity`, `gas`, `tv`, `internet`, `insurance`, `community`, `propertyTax`, `other`; campo de `ServiceContract` y `RentCollectionLine` |
| Titular | `holder` | A nombre de quién está el contrato de servicio: `owner`, `tenant` u `other` |
| Nombre del titular | `holderName` | Campo de `ServiceContract` si `holder` = `other` |
| Proveedor | `provider` | Compañía, aseguradora o administrador de un contrato de servicio |
| Número de contrato o póliza | `contractNumber` | Campo de `ServiceContract` |
| Importe de referencia | `referenceAmount` | Importe orientativo en EUR; no crea movimientos |
| Periodicidad | `periodicity` | `monthly`, `bimonthly`, `quarterly`, `semiannual`, `annual` |
| Dar de baja | `endDate` | Poner la fecha de fin de un contrato de servicio sin borrarlo |
| Fecha de renovación | `renewalDate` | Campo de `ServiceContract`; dispara el aviso si tiene valor |
| Contacto | `Contact` | Agenda común del usuario |
| Rol de contacto, oficio | `ContactRole` | Lista base y roles propios del usuario: fontanero, electricista... |
| Rol del contacto | `roleId` | Campo de `Contact`: referencia a `ContactRole` (sustituye a `role`) |
| Vínculo contacto-inmueble | `PropertyContact` | Relación N:M entre `Contact` y `Property` |
| Inquilino | `Tenant` | |
| Tipo de documento | `idType` | Campo de `Tenant`: `dni`, `nie`, `passport` u `other` |
| Número de documento | `idNumber` | Campo de `Tenant` |
| Contrato de alquiler | `Lease` | |
| Fecha de rescisión | `terminationDate` | Campo de `Lease`; fin efectivo si tiene valor |
| Renta base | `baseRent` | Campo de `Lease` (EUR; mensual o precio total según `priceMode`) y valor de `lineType` |
| Modo de precio | `priceMode` | Campo de `Lease`: `monthly` (renta mensual) o `total` (precio cerrado de la estancia) |
| Queda por cobrar | sin nombre | En un contrato `total`: `baseRent` menos lo cobrado en líneas `baseRent` |
| Fianza | `depositAmount` | Campo de `Lease`, importe en EUR |
| Suministros repercutidos | `passThroughServiceTypes` | Campo de `Lease`: lista de `ServiceType` sin repetidos |
| Movimiento | `Transaction` | Ingreso o gasto de un inmueble |
| Ingreso / gasto | `income` / `expense` | Valores de `kind` |
| Tipo de movimiento o de categoría | `kind` | Campo de `Transaction` y de `Category`: ingreso o gasto |
| Fecha | `date` | Campo de `Transaction`, sin hora |
| Importe | `amount` | En EUR, mayor que 0; en `Transaction` y `RentCollectionLine` |
| Duplicar | `duplicate` | Crear un movimiento nuevo copiando otro |
| Plantilla recurrente | `RecurringTemplate` | Propone un movimiento periódico para confirmarlo u omitirlo |
| Pendiente | `pending` | Ocurrencia propuesta de una plantilla, aún sin confirmar ni omitir |
| Próxima fecha | `nextDate` | Campo de `RecurringTemplate`: la ocurrencia que toca confirmar u omitir |
| Día del mes | `dayOfMonth` | Campo de `RecurringTemplate`, de 1 a 31 |
| Neto | `net` | Ingresos menos gastos de un inmueble en un periodo |
| Categoría | `Category` | Hay una lista base y el usuario puede añadir las suyas |
| Código | `code` | Campo de `Category` y `ContactRole`, solo en los de la lista base |
| Cobro de alquiler | `RentCollection` | Es un `Transaction` con líneas, no una tabla propia |
| Línea de cobro | `RentCollectionLine` | La renta base o un suministro repercutido |
| Tipo de línea | `lineType` | Campo de `RentCollectionLine`: `baseRent` o `passThrough` |
| Gasto de origen | `sourceExpenseId` | Gasto (factura) del que sale una línea repercutida |
| Contrato de servicio enlazado | `serviceContractId` | Referencia a `ServiceContract` |
| Contrato de alquiler enlazado | `leaseId` | Referencia a `Lease` |
| Categoría del movimiento | `categoryId` | Referencia a `Category` |
| Cobro de la línea | `transactionId` | Referencia de `RentCollectionLine` a su `Transaction` |
| Repercutir | `passThrough` | Cobrar al inquilino un suministro que paga el propietario; también valor de `lineType` y categoría base |
| Propietario (usuario dueño de los datos) | `owner` | La columna es `owner_id` |
| Usuario / admin | `user` / `admin` | Roles de Better Auth |
| Email verificado | `emailVerified` | Campo de `user` |
| Rol | `role` | Campo de `user`: `user` o `admin` |
| Emails de admin | `ADMIN_EMAILS` | Variable de entorno con los emails que tienen `role` = `admin` |
| Bloquear, bloqueado | `ban` / `banned` | El admin impide el acceso sin borrar datos |
| Motivo del bloqueo | `banReason` | Campo de `user`, obligatorio al bloquear |
| Antelación de avisos | `expiryNoticeDays` | Campo de `user`: días, de 7 a 180, 60 por defecto |
| Eliminación programada | `deletionScheduledAt` | Campo de `user`: fecha en que se borra la cuenta |
| Fecha de creación | `createdAt` | Momento de creación de un registro |
| Eliminar la cuenta | `deleteAccount` | Borra la cuenta y todos sus datos |
| Exportar datos | `exportData` | Descarga de todos los datos del usuario (RGPD) |
| Comentario | `feedback` | Fallo, mejora o pregunta que un usuario envía desde la app; solo lo lee el admin |
| Tipo de comentario | `kind` | Campo de `feedback`: `bug` (fallo), `improvement` (mejora) o `question` (pregunta) |
| Sección del comentario | `section` | Campo de `feedback`: parte de la app donde ocurrió un fallo, o `general` |
| Pregunta | `question` | Tipo de comentario: duda que el usuario envía desde la ayuda; el admin responde por correo al email de la cuenta (R-COM-12) |
| Comentario revisado | `reviewedAt` | Campo de `feedback`: fecha en que el admin lo marcó como revisado |
| Módulo | `module` | Función opcional que el usuario activa; catálogo global en base de datos |
| Módulo del usuario | `user_module` | Qué módulos tiene activados cada usuario |
| Estado del módulo | `status` | Campo de `module`: `available`, `beta`, `hidden` o `disabled` |
| Invitación a beta | `betaGranted` | Campo de `user_module`: el admin deja usar un módulo `beta` |
| Recibo formal | `receipt` | Recibo numerado y guardado; no se edita ni se borra, se anula |
| Recibo informal | sin nombre | Justificante A7 que no se guarda |
| Anular un recibo | `voidedAt` | Marca el recibo como anulado y conserva su número |
