import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { db } from '~~/server/db'
import { events, eventGuests } from '~~/server/db/schema/event'
import { accessLogs } from '~~/server/db/schema/access'
import { computeEventStats } from '~~/shared/lib/event-report'

const paramsSchema = z.object({ id: z.string().uuid() })

export default defineEventHandler(async (event) => {
  const session = await requireTenant(event)
  await requireRole(event, ['admin', 'propietario'])

  // Lazy expiration + cierre automatico de salidas antes de calcular el reporte
  await expireEvents(session.tenantId)

  const { id } = validateParams(event, paramsSchema)
  const role = session.user.role as string

  // Verify event
  const [ev] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), eq(events.tenantId, session.tenantId)))
    .limit(1)

  if (!ev) {
    throw createError({ statusCode: 404, message: 'Evento no encontrado' })
  }

  // Propietario only own unit
  if (role === 'propietario') {
    const userUnitId = (session.user as Record<string, unknown>).unitId as string | undefined
    if (ev.unitId !== userUnitId) {
      throw createError({ statusCode: 403, message: 'Sin permisos' })
    }
  }

  if (!['activo', 'completado'].includes(ev.status)) {
    throw createError({ statusCode: 400, message: 'El reporte solo esta disponible para eventos activos o completados' })
  }

  // Estado actual de los invitados: totales de asistencia
  const guests = await db
    .select({ status: eventGuests.status })
    .from(eventGuests)
    .where(eq(eventGuests.eventId, id))

  const totalGuests = guests.length
  const guestsEntered = guests.filter((g) => g.status === 'dentro' || g.status === 'salio').length
  const guestsExited = guests.filter((g) => g.status === 'salio').length
  const guestsNeverShowed = guests.filter((g) => g.status === 'pendiente').length

  // Pico, estadia media y primera/ultima hora salen de las visitas reales: un invitado
  // con reentradas tiene un access log por visita (createdAt = entrada, exitAt = salida).
  const visits = await db
    .select({ enteredAt: accessLogs.createdAt, exitedAt: accessLogs.exitAt })
    .from(accessLogs)
    .where(and(
      eq(accessLogs.tenantId, session.tenantId),
      eq(accessLogs.eventId, id),
      eq(accessLogs.entryType, 'evento'),
    ))

  const { peakOccupancy, averageStayMinutes, firstCheckIn, lastCheckOut } = computeEventStats(visits)

  return {
    data: {
      totalGuests,
      guestsEntered,
      guestsExited,
      guestsNeverShowed,
      peakOccupancy,
      averageStayMinutes,
      firstCheckIn: firstCheckIn?.toISOString() ?? null,
      lastCheckOut: lastCheckOut?.toISOString() ?? null,
    },
  }
})
