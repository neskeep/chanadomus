# Esquema de Datos — ChanaDomus

## Estrategia Multi-Tenancy
- **Enfoque**: Shared DB con `tenant_id` en todas las tablas scoped
- **Sin logica multi-tenant real en MVP** — solo estructura preparada
- Ranchos de Chana sera el unico tenant, creado por seed

## Tabla Global: tenants
```
tenants
  id: uuid (PK)
  name: text (NOT NULL)
  slug: text (UNIQUE, NOT NULL)
  config: jsonb (DEFAULT '{}') — branding, settings futuros
  status: text (DEFAULT 'active') — active, suspended
  created_at: timestamp (DEFAULT now())
  updated_at: timestamp (DEFAULT now())
```

## Patron para Tablas Tenant-Scoped
Todas las demas tablas DEBEN incluir:
```
tenant_id: uuid (FK -> tenants.id, NOT NULL)
```

## Schemas por Modulo (archivos en server/db/schema/)

| Archivo | Tablas | Modulo |
|---------|--------|--------|
| `tenant.ts` | tenants | Core |
| `auth.ts` | users, sessions, tenant_memberships | Auth |
| `unit.ts` | units, unit_residents, unit_vehicles | Viviendas |
| `access.ts` | qr_codes, access_logs, devices | Control de Acceso |
| `financial.ts` | financial_records, financial_reports | Finanzas |
| `incident.ts` | incidents, incident_updates | Incidencias |
| `communication.ts` | chat_channels, chat_messages, announcements, votes | Comunicacion |
| `provider.ts` | providers, provider_reviews | Proveedores |
| `meeting.ts` | meetings | Reuniones |
| `panic.ts` | panic_alerts | Panico |
| `regulation.ts` | regulations | Normativas |
| `staff.ts` | staff | Personal condominal |
| `notification.ts` | push_subscriptions | Notificaciones |

## Convenciones Drizzle
- Usar `pgTable()` de drizzle-orm/pg-core
- IDs: uuid con `defaultRandom()`
- Timestamps: `timestamp` con `defaultNow()`
- Enums: `pgEnum()` para tipos fijos (roles, status)
- FK: explicito con `references()`
- Indices: en columnas de busqueda frecuente + tenant_id

## Campo Cédula (user)
- `cedula`: text, nullable en DB (usuarios existentes sin dato)
- Unique index parcial: `(tenant_id, cedula) WHERE cedula IS NOT NULL`
- Obligatorio en formularios de perfil y admin (validación frontend)
- Solo backend puede setear (`input: false` en Better Auth)

## Eventos: entradas y salidas de invitados (`event.ts` + `access.ts`)
Un invitado puede entrar y salir varias veces. Solo se rechaza la entrada si su estado ya es "dentro" (`canGuestCheckIn` en `shared/lib/event-window.ts`).

| Campo (`event_guests`) | Significado |
|------------------------|-------------|
| `checked_in_at` | Hora de la ÚLTIMA entrada (no de la primera) |
| `checked_out_at`, `checked_out_by` | Salida de la visita vigente. Se limpian al volver a entrar |
| `access_log_id` | Registro de `access_logs` de la visita vigente. Cada entrada crea uno nuevo y lo reapunta |

- El historial completo de visitas vive en `access_logs` (`entry_type = 'evento'`, `event_id`): `created_at` es la entrada y `exit_at` la salida. Para contar visitas, ocupación o estadías, leer de ahí y no de `event_guests`
- `event_guests` solo refleja el estado actual del invitado (totales de asistencia)
- El informe del evento calcula pico de ocupación, estadía media por visita, primera entrada y última salida desde `access_logs` con `computeEventStats` (`shared/lib/event-report.ts`)
- Sin migración ni columnas nuevas: el cambio es de semántica (v1.11.4)

## Roles (enum)
```
user_role: 'admin' | 'propietario' | 'conserje' | 'vigilancia'
```

## Nota
Los schemas detallados de cada modulo se crean cuando se desarrolla ese modulo.
Solo `tenant.ts` se crea en el scaffolding inicial.
