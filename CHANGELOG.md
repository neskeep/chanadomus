# Changelog

All notable changes to ChanaDomus will be documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.11.4] - 2026-12-08

### Fixed
- Eventos: los invitados pueden salir y volver a entrar varias veces (ticket 5db40abb). Antes, tras registrar la salida, el botón de entrada desaparecía y el check-in rechazaba al invitado. Ahora solo se rechaza la entrada si el invitado ya está "dentro" (`canGuestCheckIn` en `shared/lib/event-window.ts`); "pendiente" y "salió" pueden entrar
- Eventos (vigilancia): botón "Volver a entrar" para los invitados que salieron mientras la entrada siga abierta (hasta 2 h después del fin del evento). El botón "Entrada" se extrae al componente genérico `CheckinButton`

### Changed
- Eventos: cada entrada crea un registro propio en `access_logs`, de modo que el historial completo de visitas queda en el control de accesos (entrada en `createdAt`, salida en `exitAt`). `event_guests.checkedInAt` pasa a guardar la hora de la última entrada, `accessLogId` apunta al registro vigente y la salida anterior se limpia (`checkedOutAt`, `checkedOutBy`)
- Eventos: un doble toque simultáneo en "Entrada" responde 200 a una petición y 409 a la otra ("El invitado ya está dentro del evento"), sin registros duplicados
- Informe del evento: el pico de ocupación, la estadía media (por visita), la primera entrada y la última salida se calculan desde `access_logs` con `computeEventStats` (`shared/lib/event-report.ts`). Los totales de asistencia siguen saliendo del estado actual del invitado
- Sin cambios para conserje, administración y propietario. La entrada sigue admitida solo hasta 2 h después del fin del evento, el cierre automático a las 24 h solo cierra invitados "dentro" y deshacer la salida (2 min) sigue funcionando

### Build
- Dockerfile: la base pasa de `node:22-alpine` a `node:22-alpine3.24`. La etiqueta móvil avanzó a Alpine 3.25, que ya no incluye `postgresql16-client`, y el build de la imagen para Hostle fallaba en `apk add`. Producción ya corría sobre Alpine 3.24.3, así que el contenido de la imagen no cambia

### Database
- Sin migraciones ni cambios de esquema

## [1.11.3] - 2026-09-25

### Changed
- Membresías: se quita la fórmula bajo el total del mes, porque el costo por unidad ya aparece en las tarjetas de tarifa

## [1.11.2] - 2026-09-25

### Changed
- Membresías: el menú y el título pasan a plural, las tarjetas de tarifa muestran el costo por unidad ("$ 4,50 c/u, total $ 333,00") y la regla de tarifa reducida repite la condición completa

## [1.11.1] - 2026-09-24

### Fixed
- Migraciones en producción (`scripts/migrate.mjs`): una sentencia precedida por una línea de comentario `--` se descartaba entera. Ahora solo se quitan las líneas de comentario. Afectó a la semilla de tarifas de la migración 0060, que se cargó después por la API

## [1.11.0] - 2026-09-24

### Added
- Membresía (backend): cálculo en vivo del cobro por unidad. Tarifa completa si la unidad tiene al menos un usuario, conserje, personal, miembro con pase activo, vehículo de residente o pase de residente; tarifa reducida en caso contrario. Las unidades inactivas siguen la misma regla y las DEMO no se cobran
- API `/api/admin/membership`: resumen del mes en curso (totales por tarifa, por tipo y tipo×tarifa), lista de unidades con filtros y paginación, historial de tarifas, cierres mensuales con su detalle y exportación CSV. Crear tarifas y cerrar o regenerar un mes queda reservado al superadmin
- Membresía (UI): panel `/admin/membresia` en el grupo Gestión con pestañas "Mes en curso" (total del mes con su cálculo, unidades por tarifa, desglose por ranchos y parcelas, regla de cobro, tabla de unidades con motivo, accesos de 30 días, movimientos y saldo, filtros, búsqueda y exportación CSV) y "Cierres" (lista por mes y detalle congelado en `/admin/membresia/:periodo` con CSV). El superadmin puede cerrar o regenerar un mes con confirmación y programar tarifas en `/admin/membresia/tarifas`; el admin del condominio lo ve en solo lectura
- Cierre mensual automático del mes anterior la primera vez que un admin abre el panel de membresía o el dashboard, con bloqueo por tenant y periodo para no duplicarlo

### Database
- Migración 0060: tablas nuevas `membership_rates`, `membership_closings` y `membership_closing_units` (aditiva, con `tenant_id`) y tarifa inicial de 4,50 / 2,00 USD desde el 2026-10-01 para cada tenant (idempotente)

## [1.10.1] - 2026-09-24

### Added
- Eventos: cuando la salida automática cierra invitados que seguían dentro, el propietario responsable recibe un aviso push con el total de invitados y el enlace al evento (el creador si es propietario de la unidad; si lo creó conserje o administración, los propietarios de la unidad). Respeta la preferencia "Anuncios"

## [1.10.0] - 2026-09-23

### Added
- Aviso descartable para activar las notificaciones en el dispositivo: botón "Activar" si el navegador lo admite, pasos para instalar la app en iPhone/iPad y cómo desbloquearlas si están bloqueadas. "Ahora no" lo oculta 7 días. Los pasos de iPhone también aparecen en Mi Chana > Notificaciones
- Fusión de roles de servicio duplicados (`POST /api/admin/service-roles/:id/merge`): mueve proveedores, personal y personal por unidad al rol destino y deja el origen inactivo con la marca "Fusionado en <destino>"; el filtro de personal ya no muestra roles inactivos sin uso
- Eventos: botón "Registrar salida de todos (N)" en vigilancia, conserje y admin (`POST /api/events/:id/checkout/all`), con confirmación y aviso del número de salidas registradas

### Fixed
- Eventos: los invitados que siguen "dentro" 24 h después del fin del evento salen automáticamente (hora de fin o de entrada si fue posterior, y cierre de su registro de acceso). La salida se muestra como "Salida automática"
- La salida de un invitado ya no sobrescribe una hora de salida registrada antes en el control de accesos

## [1.9.0] - 2026-09-23

### Added
- Alerta al crear un evento: administración recibe un aviso visual y sonoro (suave y descartable) cuando un propietario o conserje crea un evento pendiente de aprobación, y un contador en el menú Eventos
- Vigilancia recibe un aviso el día del evento (push una sola vez y banner en su inicio con los eventos de hoy)

### Database
- Migración 0059: columna `events.notified_vigilance_at` (nullable, aditiva)

## [1.8.1] - 2026-09-23

### Fixed
- Eventos: vigilancia sigue viendo un evento finalizado mientras queden invitados dentro (hasta 24 h después del fin) y puede registrar sus salidas. Antes desaparecía de su lista en cuanto pasaba a "Completado"
- Eventos: registrar la salida de un invitado ya no puede marcar a otros por toques repetidos. La lista no se reordena bajo el dedo, cada botón se bloquea mientras guarda y hay "Deshacer" durante 2 minutos
- Eventos: entrada tardía permitida hasta 2 h después del fin; check-in y check-out atómicos
- Eventos: la lista de vigilancia calcula "hoy" en hora de Caracas
- Votaciones: la fecha límite cierra a las 23:59 del día indicado (hora de Caracas). Antes cerraba a las 20:00 del día anterior
- Votaciones: el contador "Votaciones activas" y el PDF del panel ya no cuentan votaciones vencidas
- Los avisos emergentes (toasts) no se mostraban en ninguna pantalla: faltaba la hoja de estilos de la librería
- Todas las horas se muestran en hora de Caracas, sin depender de la zona del teléfono
- Cabecera sin desbordes entre 768 y 1024 px

### Changed
- Botón "Filtros" visible con texto y contador de filtros activos, separado del buscador
- Botón "Pánico" rojo con texto; al mantenerlo aparece un aviso central con la instrucción y el progreso
- Categorías de proveedores con estilo neutro basado en tokens

## [1.8.0] - 2026-09-23

### Added
- Mis Visitas: editar un pase (nombre, cédula y vigencia) mientras no se haya usado, en página completa. El QR ya compartido sigue sirviendo
- Historial "Accesos registrados a tu vivienda" con rangos Hoy / Últimos 7 días / Últimos 30 días y "Cargar más". El conserje también lo tiene
- Panel de admin: tarjeta "Notificaciones activas" y pestaña "Alcance" en Notificaciones, con resumen por rol y lista de usuarios sin avisos

### Changed
- Mis Visitas muestra primero los pases que vencen hoy; filtro de estado en pestañas visibles (Activos, Usados, Expirados, Cancelados) y "Cargar más"
- Los pases de varias entradas que ya se usaron aparecen como "Usado" y no como "Expirado"
- Formulario de nueva visita unificado para propietario y conserje

### Fixed
- El filtro de estado de Mis Visitas se aplica antes de paginar; ya no se pierden pases antiguos
- Las suscripciones push caducadas (404 y 410) se eliminan; antes solo se eliminaban con 410

## [1.7.4] - 2026-09-23

### Fixed
- Accesos: un segundo escaneo del mismo pase dentro de 90 segundos ya no crea otra entrada ni otra salida. El guardia ve "Escaneo repetido" con el tiempo transcurrido. Cubre también dos escaneos simultáneos (bloqueo por pase en la base de datos)
- Aplica a QR de visita, pases de residente, miembros del hogar, personal, pases vehiculares y webhook de lectores
- La vista del propietario ya no muestra registros de "solo salida"; las entradas sin salida desaparecen a las 24 h
- Pases vehiculares temporales: la entrada ahora guarda el token del pase, así su salida se registra sobre la misma fila

### Changed
- El historial de admin y vigilancia indica si un registro es de "solo salida" (`kind`)

## [1.7.3] - 2026-09-23

### Changed
- Chat: se ocultan los canales General e Incidencias para todos los perfiles (los mensajes se conservan). La comunicación se concentra en Vigilancia
- Cada mensaje de un canal de grupo notifica a todos los que tienen acceso a ese canal, salvo al autor y a quien lo está viendo en ese momento. Antes, con la app en segundo plano o la pantalla bloqueada, el aviso no llegaba
- Cada chat tiene su propia notificación; un aviso nuevo ya no reemplaza al de otro chat

### Fixed
- Los avisos de chat solo llegan a quien tiene acceso al canal. Antes un mensaje de Administración o Propietarios se notificaba a vigilancia y conserjes
- Las fotos enviadas por chat ahora también generan aviso
- Marcar como leído valida el acceso a la sala

## [1.7.2] - 2026-09-23

### Fixed
- Panel de administración: el gráfico "Accesos, últimos 7 días" ahora muestra hoy y los 6 días anteriores en hora de Caracas. Antes estaba desplazado 8 horas, no incluía el día actual y podía mostrar 8 barras
- "Accesos hoy" (admin, conserje y vigilancia) ahora cuenta solo accesos permitidos y coincide con la barra de hoy. Antes sumaba los escaneos rechazados
- El historial de accesos y el feed de vigilancia filtran por día de Caracas. Antes el filtro "hoy" incluía registros de la noche anterior y desde las 20:00 saltaba al día siguiente
- Incidencias por mes y exportaciones CSV/PDF del panel usan la fecha local
- La búsqueda de proveedores ignora acentos ("víveres" = "viveres")

### Changed
- Filtro de categoría de proveedores (propietario, conserje y admin): lista vertical con buscador en lugar de chips
- Zona horaria del condominio configurable en `runtimeConfig.public.appTimezone` (por defecto `America/Caracas`)

## [1.7.1] - 2026-09-23

### Fixed
- Proveedores: propietarios y conserjes ahora ven las mismas categorías que administración (roles de servicio) en el filtro del listado, en "Sugerir proveedor" y en el alta y edición de proveedores. Antes veían 10 categorías genéricas y el filtro no devolvía resultados
- La búsqueda de proveedores ahora encuentra también por categoría y por los servicios que ofrece cada proveedor, no solo por nombre
- Nuevo endpoint de solo lectura `GET /api/providers/categories` para que cualquier rol cargue las categorías

## [1.7.0] - 2026-09-02

### Added
- Cancelación de pases de visita: propietarios y conserjes pueden anular un pase activo desde Mis Visitas; el pase cancelado deja de ser válido y es rechazado al escanearlo en la alcabala

### Changed
- Mis Visitas ahora muestra primero solo los pases activos; usados, expirados y cancelados quedan disponibles tras el filtro de estado (elimina el scroll infinito)

## [1.6.2] - 2026-09-02

### Fixed
- Los eventos ahora pasan automáticamente a "Completado" al superar su fecha/hora de finalización, en administración y en el perfil de propietario
- Las votaciones ahora se cierran automáticamente al pasar su fecha límite y dejan de mostrarse como activas
- Las salidas tardías de invitados (después de finalizar el evento) ahora se registran correctamente en lugar de bloquearse

## [1.6.1] - 2026-08-20

### Fixed
- Búsqueda de proveedores ahora funciona correctamente desde el servidor en todos los roles, incluyendo paginación
- Los filtros de categoría y estado en proveedores ahora resetean la página al cambiar, evitando resultados vacíos
- Los registros de acceso antiguos sin salida (más de 24h) ya no aparecen como "En sitio" en la vista del propietario
- Se eliminaron registros de acceso duplicados generados al escanear salida múltiples veces
- El conteo de entradas en el dashboard ahora excluye registros huérfanos de solo-salida
- El cálculo de "hoy" en estadísticas del dashboard ahora usa zona horaria de Venezuela (UTC-4)

## [1.6.0] - 2026-08-06

### Added
- Módulo de Eventos completo — gestión de eventos sociales del condominio con flujo de aprobación
- Creación de eventos por propietarios y conserjes (requiere aprobación del administrador)
- Creación directa de eventos por administradores (sin aprobación)
- Gestión de invitados: agregar individual, importación en lote (texto libre), eliminar
- Vista de check-in/check-out para vigilancia con búsqueda en tiempo real y estadísticas
- Registro automático de accesos de invitados en el historial de accesos existente
- Notificaciones push al administrador cuando se crea un evento pendiente
- Notificación push al creador cuando su evento es aprobado
- Navegación "Eventos" en los 4 roles (admin, propietario, conserje, vigilancia)

### Fixed
- Propietario y conserje ahora solo pueden crear eventos para su propia unidad (validación server-side)
- Corrección de validación de UUID al crear eventos sin unidad explícita

## [1.5.1] - 2026-08-05

### Fixed
- Gráficas de accesos descuadradas por zona horaria — los datos ahora se calculan correctamente con horario de Venezuela
- Pases vehiculares temporales sin unidad asignada — el vigilante ahora puede asignar la unidad de destino al momento de escanear el pase
- Selector de fechas reemplazado por calendario visual (shadcn Calendar) en lugar del selector nativo del navegador

### Added
- Botón para desactivar notificaciones push desde Configuración > Notificaciones
- Notificaciones push para mensajes de chat — los miembros que no estén conectados reciben una notificación en su celular
- Buscador en el filtro de destino del historial de accesos — unidades organizadas por Ranchos y Parcelas para facilitar la selección
- Duración de validez configurable para códigos QR, con soporte para pases de múltiples usos
- Notificación por correo al administrador cuando se crea un nuevo ticket de soporte
- Diseño mejorado del correo de notificación de tickets de soporte

## [0.16.1] - 2026-04-20

### Fixed
- Pluralización "1 unidades en mora" → "1 unidad en mora" en dashboard admin
- Hardcoded fallback `totalUnits ?? 86` → `0` en votaciones admin
- Bug de paginación en votaciones propietario: watch reseteaba currentPage en cada trigger
- Conflicto Vite HMR WebSocket con Nitro: HMR movido a puerto 24678

### Changed
- Login page: icono Building2, spacing mejorado, card con shadow

## [0.16.0] - 2026-04-19

### Added
- API GET /api/dashboard/trends: tendencias de incidencias (6m), accesos (7d), finanzas (6m cargos vs abonos), KPIs financieros (cobrado, pendiente, tasa cobranza) (M4.3)
- API GET /api/dashboard/export/csv: resumen financiero por unidad + incidencias abiertas, BOM Excel-compatible (admin only)
- API GET /api/dashboard/export/pdf: reporte operacional con jsPDF + autoTable (stats, finanzas, incidencias) (admin only)
- Composable `useDashboard`: fetch paralelo stats+trends, exportCsv/exportPdf
- Admin dashboard rediseñado: 3 tabs (Resumen/Finanzas/Actividad), KPIs financieros, 3 graficos Chart.js (bar accesos, grouped bar finanzas, line incidencias), botones export CSV/PDF
- Dependencies: chart.js, vue-chartjs, jspdf, jspdf-autotable

### Fixed
- Hydration mismatch en dashboard: isLoading inicia true + fetch client-only

## [0.15.0] - 2026-04-19

### Added
- Drizzle schema: `meetings` table with type/status enums (M4.2)
- Migration 0015: CREATE TYPE meeting_type/meeting_status, CREATE TABLE meetings (additive-only)
- Shared types: Meeting, CreateMeeting, UpdateMeeting, MeetingType, MeetingStatus, MEETING_TYPES, MEETING_STATUSES
- API GET /api/meetings: list with filters (type, status, from/to dates), pagination, future-only default
- API POST /api/meetings: create meeting (admin only), push notification to all
- API GET /api/meetings/[id]: detail with creator name
- API PATCH /api/meetings/[id]: update meeting (admin only)
- API DELETE /api/meetings/[id]: delete meeting (admin only)
- Composable `useMeetings`: fetch, create, update, delete meetings
- Page `/admin/reuniones/`: admin management with CRUD, stats, filters, table/cards responsive
- Page `/mi-chana/reuniones/`: shared calendar view grouped by month with date badges, links Meet/Zoom
- Navigation: "Reuniones" (Calendar icon) added for all 4 roles
- Push notification on meeting creation (category 'anuncio')

## [0.14.0] - 2026-04-19

### Added
- Drizzle schema: `providers` + `provider_reviews` tables with category/status enums (M4.1)
- Migration 0014: CREATE TYPE provider_category/provider_status, CREATE TABLE providers/provider_reviews (additive-only)
- Shared types: Provider, ProviderReview, CreateProvider, UpdateProvider, CreateReview, PROVIDER_CATEGORIES
- API GET /api/providers: list with filters (category, status, search), pagination, avg rating
- API POST /api/providers: create provider (admin, conserje)
- API GET /api/providers/[id]: detail with reviews and avg rating
- API PATCH /api/providers/[id]: update provider (admin, conserje)
- API DELETE /api/providers/[id]: delete with cascade (admin only)
- API GET /api/providers/[id]/reviews: paginated reviews for a provider
- API POST /api/providers/[id]/reviews: create review (propietario, 1 per user per provider)
- API POST /api/providers/suggestions: propietario suggests provider (status 'pending'), push to admins
- Composable `useProviders`: 7 functions (fetchProviders, fetchProvider, create, update, delete, submitReview, suggestProvider)
- Page `/mi-chana/proveedores/`: shared provider directory with search, category filter, cards with ratings
- Page `/mi-chana/proveedores/[id]`: provider detail with reviews, star rating selector, edit/delete for admin
- Page `/admin/proveedores/`: admin management with table/cards, stats, pending suggestions, status toggle
- Navigation: "Proveedores" (Wrench icon) added for all 4 roles

## [0.13.0] - 2026-04-19

### Added
- PWA manifest (`manifest.webmanifest`): name, icons, standalone display, portrait orientation, theme colors (M3.4)
- PWA icons: 192px and 512px placeholder PNGs in `/public/icons/`
- Offline fallback page (`/public/offline.html`): static HTML with ChanaDomus branding
- Service Worker offline caching: cache-first for static assets, network-first for API/pages, offline fallback (M3.4)
- Apple PWA meta tags: apple-touch-icon, apple-mobile-web-app-capable, theme-color
- Drizzle schema: `push_preferences` table with 7 boolean category columns, unique index per user+tenant (M3.4)
- Migration 0013: CREATE TABLE push_preferences (additive-only)
- Shared types: PushCategory, PushPreferences, PUSH_CATEGORIES constant with labels/descriptions
- API GET /api/me/push-preferences: get or create user preferences with all-enabled defaults
- API PATCH /api/me/push-preferences: partial update with validation, upsert logic
- Push preference filtering: sendPushToAll/sendPushToRole now respect per-user category preferences
- Category mapping for legacy push categories (announcement→anuncio, incident→incidencia, poll→votacion)
- Composable `usePushPreferences`: fetch, toggleCategory with optimistic updates
- Page `/mi-chana/notificaciones`: push subscription status, 7 category toggles with Switch components
- Bell icon in header for all roles linking to notification preferences
- shadcn-vue component: Switch

## [0.12.0] - 2026-04-19

### Added
- Drizzle schema: `polls`, `poll_options`, `poll_votes` tables with enums poll_status (3) and poll_type (2) (M3.3)
- Migration 0012: CREATE TABLE polls, poll_options, poll_votes with FKs, unique index for 1 vote per unit per poll (additive-only)
- Shared types: Poll, PollOption, PollVote, PollStatus, PollType
- API GET /api/polls: list with pagination, status filter, role-based visibility, options with vote counts, userVote tracking
- API POST /api/polls: create poll with options in transaction, push notification on publish
- API GET /api/polls/[id]: detail with options, vote counts, percentages, participation
- API PATCH /api/polls/[id]: update/publish/close with push on status changes
- API DELETE /api/polls/[id]: delete with cascade (blocks active polls)
- API POST /api/polls/[id]/vote: vote as propietario (1 vote per unit enforced by unique index)
- API GET /api/polls/[id]/results: results with vote counts, percentages, participation rate
- Composable `usePolls`: fetch, create, update, publish, close, delete, vote
- Page `/admin/votaciones`: admin panel with table/cards, search, status filter, create/edit dialog with dynamic options, results with progress bars
- Page `/mi-chana/votaciones`: propietario voting view with radio buttons, "Ya votaste" badge, results with progress bars, active/closed tabs
- Navigation: Votaciones link for admin and propietario roles
- shadcn-vue components: RadioGroup, Progress

## [0.11.0] - 2026-04-19

### Added
- Drizzle schema: `announcements` table with enums announcement_category (6) and announcement_status (3) (M3.2)
- Migration 0011: CREATE TABLE announcements with FKs, 4 indices (additive-only)
- Shared types: Announcement, AnnouncementCategory, AnnouncementStatus
- API GET /api/announcements: list with pagination, category filter, role-based visibility (admin sees all, others only published)
- API POST /api/announcements: create with multipart form data, PDF attachment (max 10MB), push notification on publish
- API GET /api/announcements/[id]: single announcement detail
- API PATCH /api/announcements/[id]: update/publish/archive with auto push on first publish
- API DELETE /api/announcements/[id]: delete with PDF cleanup
- API GET /api/announcements/attachments/[filename]: serve PDF files with directory traversal protection
- Composable `useAnnouncements`: fetch, create, update, publish, archive, delete
- Page `/admin/cartelera`: admin panel with table/cards, search, category filter, create/edit dialog, publish/archive/delete actions
- Page `/mi-chana/cartelera`: community bulletin board with expandable cards, "Nuevo" badge (24h), category tabs, PDF download
- Navigation: Cartelera link added for all roles (admin → /admin/cartelera, others → /mi-chana/cartelera)

## [0.10.0] - 2026-04-19

### Added
- Drizzle schema: `chat_rooms` and `messages` tables with enum chat_room_type (M3.1)
- Migration 0010: CREATE TABLE chat_rooms, messages with FKs, indices, unique constraint (additive-only)
- Shared types: ChatRoom, ChatMessage, ChatRoomType
- Seed script: seed-chat.ts creates General, Vigilancia, Admin rooms + 86 unit rooms
- WebSocket handler: `server/routes/_ws/chat.ts` with token auth, room access control, message broadcast
- Server util: `ws-chat.ts` with peer management per room, `userCanAccessRoom` access control
- API GET /api/chat/rooms: list accessible rooms filtered by user role
- API GET /api/chat/[roomId]/messages: cursor-based pagination (50 per page) with user JOIN
- Composable `useChatRooms`: fetch and filter rooms by type
- Composable `useChatRoom`: WebSocket connection, message history, auto-reconnect, keepalive ping
- Page `/mi-chana/chat/index.vue`: room list grouped by type with icons and badges
- Page `/mi-chana/chat/[roomId].vue`: full-screen chat with message grouping, auto-scroll, connection indicator
- Navigation: Chat link added for all roles (admin, propietario, vigilancia, conserje)

### Access Control
- General room: all authenticated users
- Unit rooms: admin + unit owner only
- Vigilancia room: admin + vigilancia + conserje
- Admin room: admin only

## [0.9.0] - 2026-04-19

### Added
- Drizzle schema: `household_members`, `vehicles`, `staff` tables with enums household_relationship and staff_role (M2.4)
- Migration 0009: CREATE TABLE household_members, vehicles, staff with FKs and indices (additive-only)
- Shared types: HouseholdMember, Vehicle, Staff with role/relationship type aliases
- API GET /api/units/directory: unit list with member/vehicle counts (LEFT JOIN + COUNT DISTINCT)
- API CRUD /api/units/[id]/members: GET (list), POST (create) — admin only for mutations
- API CRUD /api/members/[id]: PATCH (update), DELETE (soft delete) — admin only
- API CRUD /api/units/[id]/vehicles: GET (list), POST (create) — admin only for mutations
- API CRUD /api/vehicles/[id]: PATCH (update), DELETE (hard delete) — admin only
- API GET /api/vehicles: global search by plate with ILIKE, includes unit number (JOIN)
- API CRUD /api/staff: GET (list with role filter), POST (create) — admin only
- API CRUD /api/staff/[id]: PATCH (update), DELETE (soft delete) — admin only
- Composable useUnitMembers: CRUD operations for household members per unit
- Composable useUnitVehicles: CRUD operations for vehicles per unit
- Composable useStaff: CRUD operations for condominium staff with role filter
- Composable useVehicleSearch: global vehicle plate search for vigilancia
- Vista admin Directorio de Unidades (/admin/unidades): card grid with member/vehicle counts, search
- Vista admin Ficha de Unidad (/admin/unidades/[id]): tabs Miembros/Vehiculos, CRUD with Dialog/AlertDialog
- Vista admin Gestion de Personal (/admin/personal): table/cards with role filter, CRUD with Dialog/AlertDialog
- Vista vigilancia Directorio de Residentes (/vigilancia/residentes): unit list + plate search
- Vista vigilancia Detalle de Unidad (/vigilancia/residentes/[id]): read-only members and vehicles
- Navigation: Unidades and Personal links for admin, Residentes link for vigilancia
- shadcn-vue component: AlertDialog

## [0.8.0] - 2026-04-19

### Added
- Drizzle schema: `incidents`, `incident_photos`, `incident_updates` tables with enums incident_status and incident_priority (M2.3)
- Migration 0008: CREATE TABLE incidents, incident_photos, incident_updates with FKs and indices (additive-only)
- Shared types: Incident, IncidentPhoto, IncidentUpdate, IncidentStatus, IncidentPriority in shared/types/incident.ts
- API POST /api/incidents: create incident with up to 3 photos (multipart), propietario only, push to admin
- API GET /api/incidents: list with filters (status, priority, unit_id, mine), pagination, JOIN user/unit names
- API GET /api/incidents/[id]: detail with photos and status update history
- API PATCH /api/incidents/[id]/status: change status with optional note (admin only), push to owner
- API GET /api/incidents/photos/[filename]: serve photos with directory traversal protection, cache headers
- Composable useIncidents: fetchIncidents (paginated/filtered), createIncident (multipart)
- Composable useIncidentDetail: fetchIncident (detail with photos/updates), updateStatus
- Vista propietario Mis Incidencias (/propietario/incidencias): card list with expand detail, status/priority badges, photos gallery, status history
- Vista propietario Nueva Incidencia (/propietario/incidencias/nueva): form with title, description, priority select, photo upload (max 3 with preview)
- Vista admin Gestion de Incidencias (/admin/incidencias): table (desktop) / cards (mobile), filters, search, dialog detail with status update form
- Navigation: Incidencias link for admin and propietario in bottom nav
- shadcn-vue component: Textarea

## [0.7.0] - 2026-04-19

### Added
- Drizzle schema: `financial_reports` table with title, file_path, month, year, uploaded_by FK, tenant FK, 2 indices (M2.2)
- Migration 0007: CREATE TABLE financial_reports (additive-only)
- Shared types: UnitSummary, FinancialReport in shared/types/financial.ts
- API GET /api/finance/summary: returns all units with calculated balance and debt flag (admin only)
- API POST /api/finance/records: create cargo/abono records with validation (admin only)
- API POST /api/finance/reports/upload: multipart PDF upload with 10MB limit, file type validation (admin only)
- API GET /api/finance/reports: paginated list of financial reports (admin/propietario)
- API GET /api/finance/reports/[filename]: serve PDF files with directory traversal protection
- Composable useFinanceSummary: fetchSummary, summaries, totalUnits, totalInDebt
- Composable useFinanceRecords: createRecord with validation
- Composable useFinancialReports: fetchReports (paginated), uploadReport (multipart)
- Composable useUnits: fetchUnits for unit dropdown
- Vista admin Panel Financiero (/admin/finanzas): 3-tab layout (Resumen table with search/sort, Registrar Movimiento form, Informes upload + list)
- Vista propietario Informes Financieros (/propietario/informes): card-based report list with download, pagination, empty state
- Navigation: Finanzas link for admin, Informes link for propietario in bottom nav
- Sonner toast notifications integrated in app.vue
- shadcn-vue components: Table, Tabs, Skeleton, Sonner, Dialog

## [0.6.0] - 2026-04-19

### Added
- Drizzle schema: `financial_records` table with record_type enum (cargo/abono), numeric(12,2) amount, unit/user/tenant FKs, 4 indices (M2.1)
- Migration 0005: CREATE TYPE record_type + CREATE TABLE financial_records (additive-only)
- Shared types: FinancialRecord, AccountStatement, RecordType in shared/types/financial.ts
- API GET /api/finance/my-account: returns movements for authenticated propietario's unit, ordered by date desc, with calculated balance (abonos - cargos)
- Composable useMyAccount: fetchStatement, balance, records, isInDebt computed refs
- Vista propietario Estado de Cuenta (/propietario/estado-cuenta): balance hero card with al-dia/en-mora badge, movements list with cargo/abono color coding, loading skeletons, empty state

## [0.4.0] - 2026-04-19

### Added
- Web Push VAPID module (M1.5): push notifications, service worker, and panic button
- Dependency: web-push 3.6.7 for server-side VAPID push notifications
- Drizzle schema: `push_subscriptions` table (user_id, endpoint, p256dh, auth, role, tenant_id)
- Drizzle schema: `panic_events` table (user_id, unit_id, tenant_id)
- Migrations 0003 (push_subscriptions) and 0004 (panic_events)
- API POST /api/push/subscribe: upsert push subscription with endpoint deduplication
- API GET /api/push/vapid-key: exposes VAPID public key to client
- API POST /api/panic: registers panic event and sends push notification to all vigilancia subscribers
- Server util web-push.ts: sendPushToRole, sendPushToUser, sendPushToAll with auto-cleanup of expired subscriptions (410 Gone)
- Composable usePushNotifications: subscribe, checkSubscription, permission state management
- Service worker (sw.js): push event handler with JSON payload, native notification with vibrate/tag/renotify, notificationclick with route navigation
- Plugin sw-register.client.ts: automatic service worker registration
- Component PanicButton.vue: 2-second press & hold with SVG progress ring, loading/triggered/error states, auto-reset after 5s
- PanicButton integrated as floating element in default layout (above bottom nav on mobile)
- VAPID_SUBJECT added to .env.example

## [0.3.0] - 2026-04-19

### Added
- Webhook access module (M1.4): hardware integration, real-time monitoring, manual entry
- Drizzle schema: `devices` table with device_key_hash authentication and status enum
- Additive migration: 4 new nullable columns on `access_logs` (visitor_name, visitor_document, unit_id, device_id)
- API POST /api/webhook/access-scan: public webhook for hardware devices (QR/RFID/PIN), authenticated via X-Device-Key header with SHA-256 hash validation
- API POST /api/access/manual: conserje/admin manual visitor entry with authorization
- API GET /api/access/logs: tenant-scoped daily access log listing with COALESCE for visitor data
- Nitro WebSocket handler (/_ws/access): real-time broadcast of access events to connected clients
- Server util ws-access.ts: global peer management with broadcastAccessEvent
- Shared types in shared/types/access.ts (EntryType, AccessResult, ScanType, WebhookScanPayload, AccessEvent)
- Composable useAccessStream: WebSocket client with auto-reconnect, heartbeat, and initial load
- Composable useQrScanner: camera-based QR scanning with jsQR, token extraction from URLs, validation
- Page /vigilancia/accesos: real-time access feed with color-coded event cards, connection status badge
- Page /vigilancia/escanear: full-screen QR scanner with camera viewfinder, overlay corners, result cards
- Page /conserje/nueva-entrada: manual entry form with unit selector, visitor type toggle, authorize/deny buttons
- Documentation: docs/webhook-access-scan.md with endpoint specs, payload examples, hardware setup (ZKTeco/Hikvision)
- Dependency: jsqr 1.4.0 for client-side QR code scanning

## [0.2.0] - 2026-04-19

### Added
- QR Access module (M1.3): generation, validation, and WhatsApp sharing
- Drizzle schema: `units` table (86 ranchos), `qr_codes` and `access_logs` tables with enums (visitor_type, entry_type, access_result)
- API POST /api/qr/generate: session-protected QR code generation with UUID v4 tokens
- API POST /api/qr/validate: public endpoint for token validation (valid/expired/used/invalid)
- API GET /api/qr/my-codes: owner's QR history with dynamic status filtering
- API GET /api/units: tenant-scoped unit listing for form selects
- Shared types in shared/types/qr.ts (QrCodeRecord, GenerateQrInput, ValidationResult)
- Composable useQr: QR generation, listing, and unit fetching logic
- Page /propietario/nueva-visita: form with visitor data, unit select, QR rendering via `qrcode` library, Web Share API for WhatsApp with clipboard fallback
- Page /propietario/mis-visitas: QR history with status filters (all/active/used/expired), expandable QR view, share functionality
- Page /acceso/[token]: public standalone page showing QR validation status with visual states (green=valid, amber=expired, blue=used, red=invalid)
- shadcn-vue components: Select, Badge, Separator
- Database seed: 86 units (R-001 to R-086) for Ranchos de Chana tenant
- Public route support: /acceso/* excluded from auth middleware (client + server)

## [0.1.0] - 2026-04-17

### Added
- Better Auth integration with email/password authentication
- PostgreSQL auth schema: user, session, account, verification tables (all with tenant_id FK)
- Admin plugin with 4 roles: admin, propietario, conserje, vigilancia
- Role-based access control with permissions system (shared/lib/permissions.ts)
- SSR-safe global route middleware with role-based protection
- Auth client with Vue composable (useAuth) for session, signIn, signOut
- Login page with shadcn-vue components (Card, Button, Input, Label)
- Default layout with top bar, role badge, sign out, and mobile bottom nav
- Auth layout for login/public pages
- Placeholder pages for all 4 role dashboards
- Server middleware protecting /api/* routes (except /api/auth/*)
- Server utils: getServerSession, requireAuth, requireRole, requireTenant
- Database seed script with admin user (uses Better Auth crypto)
- Drizzle migrations with db:generate, db:migrate, db:seed scripts
- Auto-import config for shadcn-vue ui/ components (pathPrefix: false)

## [0.0.0] - 2026-04-17

### Added
- Nuxt 4.4.2 project scaffold (minimal template, SSR, TypeScript strict)
- Tailwind CSS 4.2.2 via @tailwindcss/vite
- shadcn-vue initialized with preset a6PDm8yA (reka-luma/taupe/inter)
- Drizzle ORM 0.45.2 + PostgreSQL driver
- Better Auth 1.6.5 dependency (not yet configured)
- VueUse 14.2.1
- Docker Compose for local PostgreSQL 16
- Base `tenants` table schema (SaaS-ready architecture)
- CLAUDE.md with strict development rules
- Project documentation in .claude/context/ and .claude/state/
- Directory structure for all planned modules
