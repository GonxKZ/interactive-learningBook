/** Lo que la mesa añade a la simulación: el programa que se cambia sobre la marcha y los invariantes. */
import { describe, expect, it } from 'vitest';
import { correr, cuando, final, hacer, motor } from './_pruebas/historia.ts';
import { JUGUETE, plan } from './_pruebas/juguete.ts';
import { cuantoTarda } from './simulacion.ts';
import type { EstadoDeEnvios, Operacion } from './simulacion.ts';

const DOS = plan({ bytes: 200_192, trozos: 2, streams: [1, 1], espera: 'cada-trozo', usar: true });

describe('mandar un trozo a otro stream', () => {
  const movido = hacer(motor.iniciar(DOS), { tipo: 'mover', trozo: 2, stream: 6 }).estado;

  it('cambia sus tres órdenes y la espera que va detrás, y deja las del otro como estaban', () => {
    expect(movido.plan.streams).toEqual([1, 6]);
    expect(movido.operaciones.map(({ stream }) => stream)).toEqual([1, 1, 1, 6, 6, 6]);
    expect(movido.programa.filter(({ tipo }) => tipo === 'esperar-stream')).toEqual([
      { tipo: 'esperar-stream', trozo: 1, stream: 1 },
      { tipo: 'esperar-stream', trozo: 2, stream: 6 },
    ]);
  });

  it('deja el programa como si se hubiera escrito así desde el principio', () => {
    const otro = { ...DOS, streams: [1, 6] };
    expect(correr(movido).at(-1)?.estado.ahora).toBe(cuantoTarda(otro, JUGUETE));
  });

  it('se puede hasta que el procesador empieza a encolarlo', () => {
    const justoAntes = cuando(DOS, ({ turno }) => turno === 4);
    expect(hacer(justoAntes, { tipo: 'mover', trozo: 2, stream: 6 }).estado.plan.streams).toEqual([1, 6]);
    const yaEncolando = cuando(DOS, ({ turno }) => turno === 5);
    expect(hacer(yaEncolando, { tipo: 'mover', trozo: 2, stream: 6 }).estado).toBe(yaEncolando);
  });
});

describe('meter una espera', () => {
  it('va detrás de la orden que se está ejecutando y retrasa las siguientes', () => {
    const solapados = { ...DOS, streams: [1, 2], espera: 'al-final' as const, usar: false };
    const antes = cuando(solapados, ({ turno }) => turno === 2);
    const con = hacer(antes, { tipo: 'esperar' }).estado;
    expect(con.programa.slice(0, 5).map(({ tipo }) => tipo)).toEqual([
      'encolar',
      'encolar',
      'encolar',
      'esperar-todo',
      'encolar',
    ]);
    expect(con.programa).toHaveLength(antes.programa.length + 1);
    expect(correr(con).at(-1)?.estado.ahora).toBeGreaterThan(cuantoTarda(solapados, JUGUETE));
  });
});

describe('meter más de una espera', () => {
  it('cada una tiene su identificador, y las órdenes que ya había conservan el suyo', () => {
    const inicio = motor.iniciar(DOS);
    const una = hacer(inicio, { tipo: 'esperar' }).estado;
    const dos = hacer(una, { tipo: 'esperar' }).estado;
    const partes = (estado: EstadoDeEnvios) => motor.examinar(estado, 'procesador')?.partes ?? [];
    expect(partes(una)).toEqual(['orden-ida-1', 'orden-espera-total-1', ...partes(inicio).slice(1)]);
    expect(partes(dos)).toEqual([
      'orden-ida-1',
      'orden-espera-total-2',
      'orden-espera-total-1',
      ...partes(inicio).slice(1),
    ]);
  });
});

describe('dejar que pase el tiempo', () => {
  it('de un tirón se llega al mismo sitio que paso a paso', () => {
    expect(hacer(motor.iniciar(DOS), { tipo: 'terminar' }).estado).toEqual(final(DOS));
  });

  it('cuando ya no queda nada, no propone nada', () => {
    expect(motor.siguiente(motor.iniciar(DOS))).toEqual({ tipo: 'avanzar' });
    expect(motor.siguiente(final(DOS))).toBeNull();
  });

  it('el reloj de la mesa es el de la simulación', () => {
    expect(motor.reloj?.momento(final(DOS))).toBe(final(DOS).ahora);
    expect(motor.reloj?.describir(1500)).toBe('1,5 µs');
  });

  it('un plan imposible se ajusta antes de empezar', () => {
    expect(motor.iniciar({ ...DOS, trozos: 0, bytes: -1 }).plan.trozos).toBe(1);
  });
});

describe('los invariantes', () => {
  const incumplidos = (estado: EstadoDeEnvios): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  const fin = final({ ...DOS, streams: [1, 2] });
  const cambiar = (indice: number, cambios: Partial<Operacion>): EstadoDeEnvios => ({
    ...fin,
    operaciones: fin.operaciones.map((una, i) => (i === indice ? { ...una, ...cambios } : una)),
  });
  const enMotor = (desde: number, hasta: number | null): Partial<Operacion> => ({
    tramos: [{ bytes: 100_096, bufer: null, motor: { desde, hasta } }],
  });

  it('se cumplen al acabar', () => {
    expect(incumplidos(fin)).toEqual([]);
  });

  it('notan dos copias a la vez en el mismo motor', () => {
    const [primera, , , segunda] = fin.operaciones;
    const desde = primera?.tramos[0]?.motor?.desde ?? 0;
    const hasta = segunda?.tramos[0]?.motor?.hasta ?? 0;
    expect(incumplidos(cambiar(3, enMotor(desde + 1, hasta)))).toEqual([
      'cada motor hace una sola cosa a la vez',
    ]);
    // Una que no ha acabado no deja sitio a la siguiente.
    expect(incumplidos(cambiar(0, enMotor(desde, null)))).toContain('cada motor hace una sola cosa a la vez');
  });

  it('notan una orden que se adelanta a la de delante de su stream', () => {
    expect(incumplidos(cambiar(1, enMotor(0, 1)))).toEqual([
      'dentro de un stream, cada orden empieza cuando ha acabado la anterior',
    ]);
    expect(incumplidos(cambiar(1, enMotor(20_000, null)))).toContain(
      'dentro de un stream, cada orden empieza cuando ha acabado la anterior',
    );
  });

  it('notan un resultado usado antes de llegar, y solo lo exigen si el programa espera', () => {
    const nombre = 'ningún resultado se usa antes de llegar';
    expect(incumplidos({ ...fin, usos: [{ trozo: 1, aTiempo: false }] })).toEqual([nombre]);
    const suyo = motor.invariantes.find((uno) => uno.nombre === nombre);
    expect(suyo?.exigible?.(fin)).toBe(true);
    expect(suyo?.exigible?.({ ...fin, plan: { ...fin.plan, espera: 'ninguna' } })).toBe(false);
  });

  it('notan un total más corto que lo que ha trabajado un motor', () => {
    expect(incumplidos({ ...fin, ahora: 22_000 })).toEqual([
      'el tiempo total nunca baja de lo que ha trabajado el motor más ocupado',
    ]);
  });
});
