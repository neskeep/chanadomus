import { describe, it, expect } from 'vitest'
import { computeEventStats } from '~~/shared/lib/event-report'
import { canGuestCheckIn } from '~~/shared/lib/event-window'

const at = (hhmm: string) => new Date(`2026-09-23T${hhmm}:00Z`)

describe('canGuestCheckIn', () => {
  it('admite la primera entrada de un invitado pendiente', () => {
    expect(canGuestCheckIn('pendiente')).toBe(true)
  })

  it('admite la reentrada de un invitado que salió', () => {
    expect(canGuestCheckIn('salio')).toBe(true)
  })

  it('rechaza la entrada de un invitado que ya está dentro', () => {
    expect(canGuestCheckIn('dentro')).toBe(false)
  })
})

describe('computeEventStats', () => {
  it('sin visitas devuelve ceros y nulos', () => {
    expect(computeEventStats([])).toEqual({
      peakOccupancy: 0,
      averageStayMinutes: null,
      firstCheckIn: null,
      lastCheckOut: null,
    })
  })

  it('un ciclo de entrada y salida', () => {
    const stats = computeEventStats([{ enteredAt: at('10:00'), exitedAt: at('11:30') }])
    expect(stats.peakOccupancy).toBe(1)
    expect(stats.averageStayMinutes).toBe(90)
    expect(stats.firstCheckIn).toEqual(at('10:00'))
    expect(stats.lastCheckOut).toEqual(at('11:30'))
  })

  it('varios ciclos del mismo invitado cuentan como visitas separadas', () => {
    // Mismo invitado: 10:00-11:00 y 12:00-14:00. Nunca coincide consigo mismo.
    const stats = computeEventStats([
      { enteredAt: at('10:00'), exitedAt: at('11:00') },
      { enteredAt: at('12:00'), exitedAt: at('14:00') },
    ])
    expect(stats.peakOccupancy).toBe(1)
    // (60 + 120) / 2
    expect(stats.averageStayMinutes).toBe(90)
    expect(stats.firstCheckIn).toEqual(at('10:00'))
    expect(stats.lastCheckOut).toEqual(at('14:00'))
  })

  it('una visita sin salida suma al pico pero no a la estadía media', () => {
    const stats = computeEventStats([
      { enteredAt: at('10:00'), exitedAt: at('11:00') },
      { enteredAt: at('10:30'), exitedAt: null },
    ])
    expect(stats.peakOccupancy).toBe(2)
    expect(stats.averageStayMinutes).toBe(60)
    expect(stats.lastCheckOut).toEqual(at('11:00'))
  })

  it('solo visitas abiertas: estadía media nula y sin última salida', () => {
    const stats = computeEventStats([{ enteredAt: at('10:00'), exitedAt: null }])
    expect(stats.peakOccupancy).toBe(1)
    expect(stats.averageStayMinutes).toBeNull()
    expect(stats.lastCheckOut).toBeNull()
  })

  it('calcula el pico con visitas solapadas, sin importar el orden de entrada', () => {
    const stats = computeEventStats([
      { enteredAt: at('12:00'), exitedAt: at('13:00') },
      { enteredAt: at('10:00'), exitedAt: at('12:30') },
      { enteredAt: at('11:00'), exitedAt: at('14:00') },
      { enteredAt: at('15:00'), exitedAt: at('16:00') },
    ])
    // A las 12:00 hay 3 dentro (10:00, 11:00 y 12:00)
    expect(stats.peakOccupancy).toBe(3)
    expect(stats.firstCheckIn).toEqual(at('10:00'))
    expect(stats.lastCheckOut).toEqual(at('16:00'))
  })

  it('con empate en el mismo instante procesa las salidas antes que las entradas', () => {
    // Uno sale a las 11:00 justo cuando otro entra: nunca hay 2 dentro a la vez.
    const stats = computeEventStats([
      { enteredAt: at('10:00'), exitedAt: at('11:00') },
      { enteredAt: at('11:00'), exitedAt: at('12:00') },
    ])
    expect(stats.peakOccupancy).toBe(1)
  })

  it('redondea la estadía media al minuto', () => {
    const stats = computeEventStats([
      { enteredAt: new Date('2026-09-23T10:00:00Z'), exitedAt: new Date('2026-09-23T10:01:00Z') },
      { enteredAt: new Date('2026-09-23T10:00:00Z'), exitedAt: new Date('2026-09-23T10:02:00Z') },
    ])
    // 1,5 minutos: Math.round -> 2
    expect(stats.averageStayMinutes).toBe(2)
  })
})
