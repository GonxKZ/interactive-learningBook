import { describe, expect, it } from 'vitest';
import {
  CATALOGO,
  comprobar,
  dosCerrojos,
  filosofos,
  mcs,
  panaderia,
  peterson,
  promesaDe,
} from './algoritmos.ts';
import { buscar, claveDeMaquina, dar, pasoHacia, pasosPosibles } from './busqueda.ts';
import { estaAtascada, hayDosDentro, iniciarMaquina } from './maquina.ts';
import type { Algoritmo } from './programa.ts';
import type { Maquina, Memoria, Meta } from './tipos.ts';

const CUMPLIDA: Readonly<Record<Meta, (algoritmo: Algoritmo, maquina: Maquina) => boolean>> = {
  'dos-dentro': hayDosDentro,
  atasco: estaAtascada,
};

/** Los pasos hasta una meta, buscados hacia delante por capas y sin la tabla. */
function haciaDelante(algoritmo: Algoritmo, memoria: Memoria, desde: Maquina, meta: Meta): number | null {
  const vistas = new Set([claveDeMaquina(desde)]);
  let capa: readonly Maquina[] = [desde];
  for (let pasos = 0; capa.length > 0; pasos += 1) {
    if (capa.some((maquina) => CUMPLIDA[meta](algoritmo, maquina))) return pasos;
    capa = capa.flatMap((maquina) =>
      pasosPosibles(algoritmo, maquina).flatMap((paso) => {
        const destino = dar(algoritmo, memoria, maquina, paso);
        if (destino === null || vistas.has(claveDeMaquina(destino))) return [];
        vistas.add(claveDeMaquina(destino));
        return [destino];
      }),
    );
  }
  return null;
}

const CASOS = CATALOGO.flatMap((algoritmo) =>
  (['en-orden', 'x86'] as const).map((memoria) => ({ id: algoritmo.id, algoritmo, memoria })),
);

describe('lo que promete cada algoritmo', () => {
  it.each(CASOS)('$id con la memoria $memoria', ({ algoritmo, memoria }) => {
    const inicial = iniciarMaquina(algoritmo);
    const tabla = buscar(algoritmo, memoria);
    expect({
      exclusion: tabla?.faltan(inicial, 'dos-dentro') === null,
      avance: tabla?.faltan(inicial, 'atasco') === null,
    }).toEqual(promesaDe(algoritmo, memoria));
  });
});

describe('el camino más corto', () => {
  const CORTOS = CASOS.filter(({ algoritmo }) => algoritmo.hilos.length === 2);

  it.each(CORTOS)('$id con $memoria: nadie llega antes', ({ algoritmo, memoria }) => {
    const inicial = iniciarMaquina(algoritmo);
    for (const meta of ['dos-dentro', 'atasco'] as const) {
      expect(buscar(algoritmo, memoria)?.faltan(inicial, meta) ?? null).toBe(
        haciaDelante(algoritmo, memoria, inicial, meta),
      );
    }
  });

  it('dando siempre el paso que dice, se llega en los pasos que decía', () => {
    const algoritmo = peterson('acq_rel');
    let maquina = iniciarMaquina(algoritmo);
    for (let quedan = 6; quedan > 0; quedan -= 1) {
      expect(buscar(algoritmo, 'x86')?.faltan(maquina, 'dos-dentro')).toBe(quedan);
      const paso = pasoHacia(algoritmo, 'x86', maquina, 'dos-dentro');
      if (paso === null) throw new Error('no sabe por dónde seguir');
      maquina = dar(algoritmo, 'x86', maquina, paso) ?? maquina;
    }
    expect(hayDosDentro(algoritmo, maquina)).toBe(true);
    expect(pasoHacia(algoritmo, 'x86', maquina, 'dos-dentro')).toBeNull();
  });

  it('no hay paso que dar si no se puede llegar', () => {
    const algoritmo = peterson();
    expect(pasoHacia(algoritmo, 'x86', iniciarMaquina(algoritmo), 'dos-dentro')).toBeNull();
  });

  it('se sabe cuándo se ha perdido la ocasión', () => {
    const algoritmo = dosCerrojos(false);
    const conUno = dar(algoritmo, 'en-orden', iniciarMaquina(algoritmo), { tipo: 'avanzar', hilo: 1 });
    const conLosDos = conUno && dar(algoritmo, 'en-orden', conUno, { tipo: 'avanzar', hilo: 1 });
    if (conUno === null || conLosDos === null) throw new Error('no ha podido cogerlos');
    const tabla = buscar(algoritmo, 'en-orden');
    expect(tabla?.faltan(conUno, 'atasco')).toBe(1);
    expect(tabla?.faltan(conLosDos, 'atasco')).toBeNull();
  });
});

describe('la tabla', () => {
  it('cuenta los estados distintos', () => {
    expect(buscar(comprobar, 'en-orden')?.estados).toBe(29);
    expect(buscar(peterson(), 'en-orden')?.estados).toBe(34);
    expect(buscar(peterson('acq_rel'), 'x86')?.estados).toBe(281);
    expect(buscar(filosofos(5, false), 'en-orden')?.estados).toBe(2623);
  });

  it('se calcula una vez, y distingue la memoria y el número de hilos', () => {
    expect(buscar(panaderia(2), 'x86')).toBe(buscar(panaderia(2), 'x86'));
    expect(buscar(filosofos(4, false), 'x86')).not.toBe(buscar(filosofos(3, false), 'x86'));
    expect(buscar(peterson('acq_rel'), 'x86')).not.toBe(buscar(peterson('acq_rel'), 'en-orden'));
  });

  it('no contesta a medias si hay demasiados estados', { timeout: 60_000 }, () => {
    expect(buscar(mcs(5), 'x86')).toBeNull();
    expect(pasoHacia(mcs(5), 'x86', iniciarMaquina(mcs(5)), 'dos-dentro')).toBeNull();
  });

  it('dos máquinas iguales tienen la misma clave, y si cambia algo ya no', () => {
    const maquina = iniciarMaquina(comprobar);
    const [primero, segundo] = maquina.hilos;
    if (primero === undefined || segundo === undefined) throw new Error('faltan hilos');
    const distintas: readonly Maquina[] = [
      maquina,
      { ...maquina, memoria: { echado: 1 } },
      { ...maquina, cerrojos: { m: 1 } },
      { ...maquina, dormidos: [{ hilo: 1, en: 'cv' }] },
      { ...maquina, hilos: [{ ...primero, linea: 2 }, segundo] },
      { ...maquina, hilos: [primero, { ...segundo, linea: 2 }] },
      { ...maquina, hilos: [{ ...primero, registros: { r1: 1 } }, segundo] },
      { ...maquina, hilos: [{ ...primero, bufer: [{ lugar: 'echado', valor: 1 }] }, segundo] },
      { ...maquina, hilos: [{ ...primero, bufer: [{ lugar: 'echado', valor: 0 }] }, segundo] },
    ];
    expect(new Set(distintas.map(claveDeMaquina)).size).toBe(distintas.length);
    expect(claveDeMaquina(structuredClone(maquina))).toBe(claveDeMaquina(maquina));
  });
});
