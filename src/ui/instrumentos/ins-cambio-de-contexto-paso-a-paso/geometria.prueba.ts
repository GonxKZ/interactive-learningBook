import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDelCambio } from '#dominio/instrumentos/ins-cambio-de-contexto-paso-a-paso/instrumento.ts';
import type {
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-cambio-de-contexto-paso-a-paso/instrumento.ts';
import {
  deQuienSon,
  duenoDe,
  estaViejo,
  mudanzaDe,
  pilaEnUso,
  REGISTROS,
  sinDueno,
  viajesDe,
} from './geometria.ts';

const { iniciar, reducir, examinar } = mesaDelCambio.motor;
const alternativas = mesaDelCambio.motor.alternativas ?? (() => []);
const siguiente = mesaDelCambio.motor.siguiente ?? (() => null);

const BASE: Configuracion = { procesos: ['shell', 'cat'], porTurno: 1, guardaAlEntrar: true };

/** Los estados por los que se pasa si nadie toca nada. */
function historia(configuracion: Configuracion, pasos: number): readonly Estado[] {
  const estados = [iniciar(configuracion)];
  for (let paso = 0; paso < pasos; paso += 1) {
    const antes = estados.at(-1);
    const accion = antes === undefined ? null : siguiente(antes);
    if (antes === undefined || accion === null) break;
    estados.push(reducir(antes, accion).estado);
  }
  return estados;
}

/** Un estado por cada fase, en el orden en que salen. */
const porFases = (estados: readonly Estado[]): readonly Estado[] =>
  estados.filter(({ fase }, sitio) => estados.findIndex((otro) => otro.fase === fase) === sitio);

describe('de quién es cada cosa', () => {
  it('el reloj solo cambia el pc, y lo demás sigue siendo del programa hasta que se guarda', () => {
    const [entrado] = historia(BASE, 12).filter(({ fase }) => fase === 'recien-entrado');
    expect(entrado).toBeDefined();
    if (entrado === undefined) return;
    expect(REGISTROS.map((registro) => duenoDe(entrado, registro))).toEqual([
      'nucleo',
      'proceso',
      'proceso',
      'proceso',
      'proceso',
    ]);
  });

  it('en cada fase se dice de quién son los registros y en qué pila se trabaja', () => {
    expect(
      porFases(historia(BASE, 20)).map(
        (estado) => `${estado.fase}: ${deQuienSon(estado)} / ${pilaEnUso(estado).de}`,
      ),
    ).toEqual([
      'usuario: de shell / proceso',
      'recien-entrado: de shell, menos el pc / proceso',
      'guardado: de shell, menos el pc / proceso',
      'en-el-nucleo: del núcleo, por shell / nucleo',
      'cede: del núcleo, por shell / nucleo',
      'carga-planificador: del núcleo, por shell / nucleo',
      'planificador: del planificador / planificador',
      'elegido: del planificador / planificador',
      'carga-proceso: del planificador / planificador',
      'vuelve: del núcleo, por cat / nucleo',
    ]);
  });

  it('dentro de su ficha no se repite el nombre', () => {
    expect(
      ['yield de shell', 'pila del núcleo para shell', 'shell+8', 'forkret'].map((valor) =>
        sinDueno(valor, 'shell'),
      ),
    ).toEqual(['yield', 'pila del núcleo', 'shell+8', 'forkret']);
  });
});

describe('lo guardado', () => {
  const viejos = (configuracion: Configuracion): number =>
    historia(configuracion, 40).filter((estado) =>
      estado.procesos.some((proceso) => estaViejo(estado, proceso)),
    ).length;

  it('nunca está viejo si uservec guarda, y sí en cuanto deja de hacerlo', () => {
    expect(viejos(BASE)).toBe(0);
    expect(viejos({ ...BASE, guardaAlEntrar: false })).toBeGreaterThan(0);
  });
});

describe('las mudanzas', () => {
  const enCorto = (configuracion: Configuracion): readonly string[] => {
    const estados = historia(configuracion, 20);
    return estados.flatMap((estado, sitio) => {
      const antes = estados[sitio - 1] ?? null;
      const mudanza = mudanzaDe(antes, estado);
      return mudanza === null ? [] : [`${mudanza.hacia}: ${mudanza.hoja}`];
    });
  };

  it('en una vuelta entera se guarda tres veces y se repone otras tres', () => {
    expect(enCorto(BASE).slice(0, 6)).toEqual([
      'memoria: proceso-1/trapframe',
      'memoria: proceso-1/context',
      'procesador: planificador/context',
      'memoria: planificador/context',
      'procesador: proceso-2/context',
      'procesador: proceso-2/trapframe',
    ]);
  });

  it('si uservec no guarda, falta la primera', () => {
    expect(enCorto({ ...BASE, guardaAlEntrar: false })[0]).toBe('memoria: proceso-1/context');
  });

  it('al guardar viaja el pc del programa, y no el de uservec', () => {
    const estados = historia(BASE, 12);
    const sitio = estados.findIndex(({ fase }) => fase === 'guardado');
    const [antes, luego] = [estados[sitio - 1], estados[sitio]];
    if (antes === undefined || luego === undefined) throw new Error('No se ha llegado a guardar');
    const [pc] = viajesDe(antes, luego);
    expect(pc).toMatchObject({
      desde: 'procesador/pc',
      hacia: 'proceso-1/trapframe',
      que: luego.procesos[0]?.trapframe.pc,
    });
    expect(antes.registros.pc).toBe('uservec');
  });
});

describe('en cualquier historia', () => {
  const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
    procesos: fc.constantFrom(['shell'], ['shell', 'cat'], ['shell', 'cat', 'wc']),
    porTurno: fc.integer({ min: 0, max: 5 }),
    guardaAlEntrar: fc.boolean(),
  });

  conPropiedades.prop([configuraciones, fc.array(fc.nat(7), { maxLength: 60 })])(
    'los registros viajan entre piezas que están, de uno en uno y dentro del paso',
    (configuracion, dados) => {
      let antes = iniciar(configuracion);
      for (const dado of dados) {
        // Unas veces sigue solo, y otras se elige qué pasa.
        const posibles = [siguiente(antes), ...alternativas(antes)];
        const accion = posibles[dado % posibles.length] ?? null;
        if (accion === null) return;
        const luego = reducir(antes, accion).estado;
        const viajes = viajesDe(antes, luego);
        expect(viajes.length > 0).toBe(mudanzaDe(antes, luego) !== null);
        for (const [lugar, { desde, hacia, que, tramo = [0, 1] }] of viajes.entries()) {
          expect(examinar(antes, desde)).not.toBeNull();
          expect(examinar(luego, hacia)).not.toBeNull();
          expect(que).not.toBe('');
          expect(tramo[0]).toBeGreaterThanOrEqual(viajes[lugar - 1]?.tramo?.[0] ?? 0);
          expect(tramo[1]).toBeGreaterThan(tramo[0]);
          expect(tramo[1]).toBeLessThanOrEqual(0.95 + Number.EPSILON);
        }
        antes = luego;
      }
    },
  );
});
