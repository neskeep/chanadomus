/**
 * Estadisticas del informe de un evento a partir de las visitas reales.
 *
 * Un invitado puede entrar y salir varias veces (reentradas), y cada entrada crea su
 * propio access log. Por eso el calculo parte de visitas (una por access log) y no de
 * una unica entrada/salida por invitado.
 *
 * Funcion pura (sin Nuxt/Nitro): se usa en el servidor y se testea con vitest.
 */

export interface EventVisit {
  enteredAt: Date
  /** null = la visita sigue abierta (el invitado no ha salido). */
  exitedAt: Date | null
}

export interface EventStats {
  peakOccupancy: number
  averageStayMinutes: number | null
  firstCheckIn: Date | null
  lastCheckOut: Date | null
}

const MINUTE_MS = 60 * 1000

export function computeEventStats(visits: EventVisit[]): EventStats {
  // Linea de tiempo +1 (entrada) / -1 (salida). Con el mismo instante, las salidas van
  // antes que las entradas para no inflar el pico con un relevo simultaneo.
  const timeline: { time: number; delta: 1 | -1 }[] = []
  const stayMinutes: number[] = []
  let firstCheckIn: Date | null = null
  let lastCheckOut: Date | null = null

  for (const visit of visits) {
    timeline.push({ time: visit.enteredAt.getTime(), delta: 1 })
    if (!firstCheckIn || visit.enteredAt < firstCheckIn) firstCheckIn = visit.enteredAt

    if (visit.exitedAt) {
      timeline.push({ time: visit.exitedAt.getTime(), delta: -1 })
      if (!lastCheckOut || visit.exitedAt > lastCheckOut) lastCheckOut = visit.exitedAt
      stayMinutes.push((visit.exitedAt.getTime() - visit.enteredAt.getTime()) / MINUTE_MS)
    }
  }

  timeline.sort((a, b) => a.time - b.time || a.delta - b.delta)

  let current = 0
  let peakOccupancy = 0
  for (const entry of timeline) {
    current += entry.delta
    if (current > peakOccupancy) peakOccupancy = current
  }

  const averageStayMinutes = stayMinutes.length > 0
    ? Math.round(stayMinutes.reduce((a, b) => a + b, 0) / stayMinutes.length)
    : null

  return { peakOccupancy, averageStayMinutes, firstCheckIn, lastCheckOut }
}
