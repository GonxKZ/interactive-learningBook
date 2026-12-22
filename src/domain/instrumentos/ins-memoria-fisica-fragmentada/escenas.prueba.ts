import { describe, expect, it } from 'vitest';
import { mesaDeLaMemoriaFragmentada } from './instrumento.ts';
import { marcosLibres } from './memoria.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDeLaMemoriaFragmentada;

const escena = (id: string): (typeof escenarios)[number] => {
  const encontrada = escenarios.find((escenario) => escenario.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena ${id}`);
  return encontrada;
};

const acabar = (configuracion: Configuracion): Estado => {
  let estado = motor.iniciar(configuracion);
  for (
    let accion: Accion | null = motor.siguiente(estado);
    accion !== null;
    accion = motor.siguiente(estado)
  ) {
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
};

const lasDos = (id: string): readonly [Estado, Estado] => {
  const { configuracion, comparar } = escena(id);
  if (comparar === undefined) throw new Error(`${id} no compara nada`);
  return [acabar(configuracion), acabar(comparar.configuracion)];
};

const marcosDelProceso = ({ marcos }: Estado): number =>
  marcos.filter((ocupante) => ocupante?.de === 'tuya').length;

describe('las escenas enseñan lo que prometen', () => {
  it('reservar gasta más fallos y adelantarse gasta más memoria', () => {
    const [reserva, adelanto] = lasDos('reservar-o-adelantarse');
    expect([reserva.fallos, marcosDelProceso(reserva)]).toEqual([19, 19]);
    expect([adelanto.fallos, marcosDelProceso(adelanto)]).toEqual([2, 32]);
    expect(reserva.regiones.map(({ forma }) => forma)).toEqual(['enorme', 'reservada']);
  });

  it('con los mismos marcos libres, solo cabe si están juntos', () => {
    const { configuracion, comparar } = escena('hay-sitio-y-no-cabe');
    const libres = [configuracion, comparar?.configuracion ?? configuracion].map((una) =>
      marcosLibres(motor.iniciar(una).marcos),
    );
    expect(libres).toEqual([48, 48]);
    const [repartidos, juntos] = lasDos('hay-sitio-y-no-cabe');
    expect([repartidos.fallos, juntos.fallos]).toEqual([16, 1]);
  });

  it('para vaciar un bloque basta con mover lo que hay en él', () => {
    const estado = acabar(escena('compactar').configuracion);
    expect(estado).toMatchObject({ copias: 5, fallos: 1, regiones: [{ forma: 'enorme', bloque: 0 }] });
  });

  it('cuatro páginas fijas repartidas estropean toda la memoria, y juntas solo un bloque', () => {
    const [repartidas, juntas] = lasDos('una-pagina-que-no-se-mueve');
    expect(repartidas.regiones[0]?.forma).toBe('pequenas');
    expect(juntas.regiones[0]?.forma).toBe('enorme');
    expect(marcosLibres(repartidas.marcos)).toBeGreaterThan(16);
    expect([repartidas.copias, juntas.copias]).toEqual([7, 7]);
  });

  it('en las dos la compactación ha llegado hasta el final', () => {
    const { configuracion, comparar } = escena('una-pagina-que-no-se-mueve');
    for (const una of [configuracion, comparar?.configuracion ?? configuracion]) {
      const antesDeTocar = acabar({ ...una, guion: una.guion.slice(0, -1) });
      expect(motor.reducir(antesDeTocar, { tipo: 'mover' }).sucesos[0]?.tipo).toBe('nada-que-mover');
    }
  });
});

describe('el ejercicio de la escena libre', () => {
  const vacia = motor.iniciar(escena('libre').configuracion);
  const ocupar = (marcos: readonly number[], que: 'otro' | 'sistema'): Estado =>
    marcos.reduce<Estado>(
      (estado, marco) => motor.reducir(estado, { tipo: 'colocar', marco, que }).estado,
      vacia,
    );
  const unaPorBloque = [3, 20, 37, 54, 71, 88];
  const compactar = (estado: Estado): Estado => {
    let actual = estado;
    for (;;) {
      const { estado: despues, sucesos } = motor.reducir(actual, { tipo: 'mover' });
      if (sucesos[0]?.tipo === 'nada-que-mover') return actual;
      actual = despues;
    }
  };
  const bloquesEnteros = (estado: Estado): string | undefined =>
    motor.examinar(estado, 'memoria')?.cifras?.find(({ nombre }) => nombre === 'Bloques libres enteros')
      ?.valor;

  it('son seis bloques de 16 marcos vacíos', () => {
    expect(bloquesEnteros(vacia)).toBe('6');
    expect(marcosLibres(vacia.marcos)).toBe(96);
  });

  it('una página de otro proceso en cada bloque los inutiliza todos, y compactar recupera cinco', () => {
    const estado = ocupar(unaPorBloque, 'otro');
    expect(bloquesEnteros(estado)).toBe('0');
    expect(bloquesEnteros(compactar(estado))).toBe('5');
  });

  it('con la mitad ocupada, compactar recupera tres', () => {
    const pares = Array.from({ length: 48 }, (_, marco) => marco * 2);
    expect(bloquesEnteros(compactar(ocupar(pares, 'otro')))).toBe('3');
  });

  it('si son del sistema operativo, no hay nada que recuperar', () => {
    expect(bloquesEnteros(compactar(ocupar(unaPorBloque, 'sistema')))).toBe('0');
  });
});
