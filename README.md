# FindIt

Aplicación web para gestionar objetos perdidos y encontrados en el campus de la ESPE Sede Santo Domingo.
Es una SPA en Angular 22 (componentes standalone, signals y formularios reactivos) con datos simulados en
el navegador. Proyecto del segundo parcial de *Programación integrativa de componentes web*.

## Cómo ejecutar

Requiere Node.js 22.22.3 o superior de la rama 22, o 24.15 o superior.

```bash
npm ci              # instalar dependencias
npm start           # desarrollo en http://localhost:4200
npm run test:ci     # pruebas automatizadas (Vitest)
npm run build       # compilación de producción en dist/findit/browser
npm run build:gh    # igual, con base /findit/ para GitHub Pages
```

Los datos se guardan en `localStorage`. Para volver a los datos iniciales: entrar como administrador y usar
**Administrar → Restablecer datos de demostración**.

## Cuentas de demostración

Todas usan la contraseña `Demo2026*`. También aparecen en la pantalla de inicio de sesión.

| Correo | Rol | Para probar |
|---|---|---|
| `andrea.morales@espe.edu.ec` | Usuario | Perdió una mochila y una calculadora que tienen coincidencias |
| `carlos.vera@espe.edu.ec` | Usuario | Encontró la mochila y unas llaves |
| `maria.cedeno@espe.edu.ec` | Usuario | Encontró la calculadora y unos audífonos |
| `admin@espe.edu.ec` | Administrador | Moderación y reportes |

## Roles

| Rol | Puede | No puede |
|---|---|---|
| Visitante | Explorar, buscar, filtrar y ver el detalle de un objeto | Publicar o reclamar (se le pide iniciar sesión y luego regresa) |
| Usuario (`@espe.edu.ec`) | Publicar, editar, archivar, reclamar, aceptar o rechazar reclamos de sus hallazgos, reportar | Reclamar lo suyo o reclamar dos veces el mismo objeto; editar o eliminar una publicación con reclamos en curso |
| Administrador | Aprobar o rechazar publicaciones, retirar con motivo, resolver reportes y consultar estadísticas | Publicar, contactar, reclamar, participar en entregas o editar publicaciones de usuarios |

Los permisos se validan en los servicios, no solo en la interfaz.

## Flujo completo

1. **Publicar.** Un asistente de 3 pasos publica una pérdida o un hallazgo. Queda pendiente hasta la aprobación de la administración. Un
   hallazgo pide además dónde queda el objeto, una pregunta de verificación (pública) y su respuesta correcta
   (privada).
2. **Coincidencias.** El motor compara pérdidas con hallazgos de la misma categoría en un rango de ±15 días:
   `0.35·categoría + 0.25·lugar + 0.20·fecha + 0.20·texto`. Desde 0.60 se sugiere y se avisa a ambas partes.
   Es solo una sugerencia, con porcentaje, desglose y comparación lado a lado.
3. **Contactar.** Cualquier usuario inicia un contacto privado desde una publicación activa. El autor responde, acepta o rechaza. Si acepta, se crea un caso abierto y el dueño aporta detalles para verificarlo. Nunca ve la respuesta correcta.
4. **Verificar.** Quien encontró compara ambas respuestas, con una pista de parecido, y acepta o rechaza. Al
   aceptar, cada parte ve el contacto de la otra.
5. **Entregar.** Quien encontró marca «entregado» y el dueño confirma que lo recibió. El caso se cierra y las
   publicaciones quedan resueltas.
6. **Reportar.** Con el contacto habilitado, cualquiera de las dos partes puede reportar un problema; la
   administración decide y ambas reciben la decisión.

Estados de un reclamo: `abierto → confirmada → entregado → cerrado`. Desde `abierto` también se cierra por
rechazo o por expirar.

## Requerimientos y vistas

| Requerimiento | Qué hace | Vista |
|---|---|---|
| RF01 | Publicar un objeto perdido | `/publicar` |
| RF02 | Publicar un objeto encontrado, con pregunta y respuesta de verificación | `/publicar` |
| RF03 | Ver las publicaciones en tarjetas | Inicio: `/` |
| RF04 | Filtrar por tipo, categoría, lugar y fechas | Inicio: `/`; Admin: `/admin?tab=moderacion` |
| RF05 | Buscar por título o descripción | Inicio: `/`; Admin: `/admin?tab=moderacion` |
| RF06 | Ver el detalle de un objeto | Detalle: `/objeto/:id` |
| RF07 | Coincidencias con porcentaje, desglose y comparación | Detalle: `/objeto/:id`; Mi espacio: `?tab=coincidencias` |
| RF08 | Reclamar un objeto respondiendo la pregunta | Detalle: `/objeto/:id` |
| RF09 | Cambiar el estado del caso: aceptar, rechazar, entregar; confirmar la recepción; resolver reportes | Mi espacio: `?tab=recibidos` (quien encontró) y `?tab=reclamos` (el dueño confirma que lo recibió); Admin: `/admin?tab=reportes` |
| RF10 | Editar, archivar, reactivar y eliminar publicaciones | Mi espacio: `?tab=publicaciones` (la edición abre `/publicar/:id/editar`) |
| RF11 | Notificaciones internas con contador | Mi espacio: `?tab=avisos` |
| RF12 | Registro, perfil e historial | `/login`, `/registro`; Mi espacio: `?tab=perfil`, `?tab=publicaciones` y `?tab=reclamos` |
| CU12 | Moderación posterior de publicaciones | Admin: `/admin?tab=moderacion` |
| RNF03 | Estilos aislados con Shadow DOM | Componentes marcados en la tabla siguiente |

Todas las vistas se cargan de forma diferida y tienen título propio. Los guards protegen `/publicar`,
`/mi-espacio` y `/admin`.

## Componentes reutilizables

Están en `src/app/shared/components`. Cada uno tiene su prueba.

| Componente | Shadow DOM | Entradas y salidas principales | Dónde se usa |
|---|:---:|---|---|
| `item-card` | Sí | `pub`, `mostrarEstado`, `acciones` → `accion` | Inicio, Mi espacio (publicaciones y coincidencias), Detalle |
| `status-badge` | Sí | `valor` | Detalle, Admin, asistente de publicar, `item-card`, `match-card`, `caso-estado` |
| `filter-bar` | Sí | `valor`, `placeholder` → `cambio` | Inicio, Admin |
| `publicacion-form` | Sí | `inicial`, `tipoInicial`, `error` → `guardar`, `cancelar` | Publicar y Editar |
| `confirm-dialog` | No | `abrir(opciones)` devuelve el motivo o `null` | Publicar, Mi espacio, Admin |
| `empty-state` | No | `icono`, `titulo`, `texto`, `textoAccion` → `accion` | Inicio, Detalle, Publicar, Mi espacio, Admin |
| `field-error` | No | `errores`, `visible`, `texto` | Acceso, Detalle, Perfil, `filter-bar`, `publicacion-form`, `confirm-dialog` |
| `tabs` | No | `pestanas`, `activa`, `etiqueta` → `cambio` | Mi espacio, Admin |
| `pagination` | No | `pagina`, `total`, `porPagina` → `cambio` | Inicio, Admin |
| `caso-estado` | No | `caso`, `contacto` | Detalle, Mis reclamos, Reclamos recibidos, Reportes |
| `match-card` | No | `vista`, `comparar`, `descartable`, `reclamo` → `descartar` | Detalle, Mi espacio (coincidencias) |
| `score-ring` | No | `valor`, `tam`, `etiqueta` | Comparación, Reclamos recibidos, `match-card` |
| `match-breakdown` | No | `desglose` | Comparación, `match-card` |
| `icon` | No | `nombre`, `tam`, `etiqueta` | Toda la aplicación |
| `toast-container` | No | Lee `ToastService` | Estructura general |

Para comprobar el Shadow DOM: abrir las herramientas del navegador sobre cualquier tarjeta y ver `#shadow-root`.
Los estilos globales no entran en él, así que esos componentes incluyen `shared/styles/_controles.scss` con
`@use`; solo las variables CSS `--fi-*` lo atraviesan.

## Organización del código

```
src/app
├── core       modelos, datos simulados, servicios (reglas y permisos), guards y utilidades puras
├── shared     componentes reutilizables, estilos compartidos y utilidades de interfaz
├── layout     cabecera, barra inferior móvil y pie
└── features   una carpeta por vista
```

Los componentes llaman a los servicios y muestran el resultado. `StorageService` es el único que conoce
`localStorage`, para poder reemplazarlo por una API sin tocar la interfaz.

Las imágenes se reducen a 800 px como máximo y se guardan en JPEG. Si el navegador no puede guardar, la
aplicación lo avisa.

## Decisiones que difieren del informe del primer parcial

1. **Aprobación previa.** Las publicaciones nuevas, editadas o reactivadas quedan pendientes. La administración aprueba, rechaza con motivo o retira contenido activo; el autor recibe el resultado.
2. **Verificación por pregunta y respuesta.** La hace quien encontró el objeto, no la administración: compara la
   respuesta de quien reclama con la correcta y decide.
3. **Parecido mínimo de texto en el motor de coincidencias.** Categoría y lugar iguales ya suman el umbral
   de 0.60. Se exige además un parecido de texto de 0.10 para no sugerir objetos sin ninguna palabra en común.
4. **Los casos los gestiona quien encontró el objeto.** La administración solo resuelve los reportes de las
   partes. Si el caso ya estaba cerrado, la decisión se guarda sin cambiar su resultado.
5. **La administración ve la respuesta correcta solo para resolver reportes.** `respuestaPrivada` la entrega a
   quien encontró el objeto y, a la administración, únicamente mientras haya un reporte sin resolver sobre esa
   publicación. Se muestra en la sección Reportes, nunca en el detalle. Quien reclama nunca la ve.
6. **Los reclamos expiran a los 7 días** si quien encontró no responde, y entonces se puede volver a reclamar.
   Un reclamo rechazado no se puede repetir.

La autenticación es simulada: el hash de las claves no es seguro y solo evita guardarlas en texto plano. En la
API real lo hará el servidor.

## Despliegue

`.github/workflows/deploy.yml` ejecuta las pruebas y la compilación en cada *push* y *pull request* a `main`, y
publica en GitHub Pages los *push* a `main`. Pasos, una sola vez:

1. Subir el proyecto a un repositorio de GitHub con la rama `main`.
2. En **Settings → Pages → Build and deployment**, elegir **GitHub Actions** como *Source*.

La ruta base es el nombre del repositorio. `index.html` se copia a `404.html` para que los enlaces directos,
como `/objeto/2`, abran la aplicación.

### Contactos y moderación

Los usuarios pueden iniciar un contacto privado desde cualquier publicación activa, perdida o encontrada. Publicar un hallazgo es opcional. La solicitud expresa la aceptación del emisor; el autor puede responder, aceptar o rechazar en Mi espacio → Mensajes. Al aceptar se crea un caso abierto de verificación con dueño y responsable del hallazgo explícitos. El dueño aporta detalles; quien encontró verifica, acepta y marca la entrega; el dueño confirma la recepción. Los datos personales se revelan solo a las dos partes después de verificar y aceptar el caso.

La administración revisa publicaciones, retira contenido con motivo, resuelve reportes de casos y mensajes y consulta estadísticas básicas. Solo accede a conversaciones reportadas y no participa en las entregas ni edita contenido de otros usuarios. Categorías y lugares siguen siendo catálogos fijos.

El prototipo conserva los datos en localStorage: los permisos y la privacidad se aplican en los servicios y las vistas del navegador. Una versión de producción debe validar estos permisos y filtrar los datos privados en una API autenticada.
