/** Lo que cumple la mesa haga lo que haga el lector, además del contrato que comprueba el arnés. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { explicar, probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { revisarRecorrido } from '#aplicacion/laboratorio/revision.ts';
import { FIGURAS, TIPOS_DE_FIGURA } from '../comun/figuras.ts';
import type { Figura } from '../comun/figuras.ts';
import type { Estado } from './estado.ts';
import { areaEsperada } from './maquina.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Accion } from './sucesos.ts';
import type { Configuracion, Modo } from './tipos.ts';

const PIEZAS = [
  'c/lista/1',
  'c/objeto-1/ops',
  'c/tabla-circulo/area',
  'c/funcion-circulo-area',
  'cpp/lista/1',
  'cpp/objeto-1/vptr',
  'cpp/objeto-1/forma/vptr',
  'cpp/tabla-circulo/area',
  'cpp/tabla-circulo/segunda/area',
  'cpp/ajuste-circulo-area',
  'java/lista/2',
  'java/objeto-1/clase',
  'java/clase-circulo/hueco-5',
  'java/procesador/rax',
  'rust/lista/1-tabla',
  'rust/cuentas',
  'rust-2/suma',
  'nadie',
  'c/nada/de/esto',
];

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant({ tipo: 'paso' } as const),
  fc.constant({ tipo: 'llamada' } as const),
  fc.record({
    tipo: fc.constant('avanzar' as const),
    franja: fc.constantFrom('c', 'cpp', 'java', 'rust', 'go'),
  }),
  fc.record({ tipo: fc.constant('tocar' as const), pieza: fc.constantFrom(...PIEZAS) }),
);

// Cada paso examina las cuatro franjas enteras, casi doscientas piezas: con cien historias no cabe en el plazo.
probarAccionesDelLector(mesa, acciones, { historias: 50 });

/** Lo encontró la integración continua con la semilla 1015684623. */
it('con dos bases, dos llamadas de una vez señalan solo lo que ha cambiado', () => {
  const [dosBases] = mesa.escenarios.filter(({ id }) => id === 'dos-bases');
  if (dosBases === undefined) throw new Error('Falta la escena «dos-bases»');
  const llamada = { tipo: 'propia', accion: { tipo: 'llamada' } } as const;
  for (const historia of [0, 1]) {
    const defectos = revisarRecorrido({ ...mesa, escenarios: [dosBases] }, historia, [llamada, llamada]);
    expect(explicar(defectos)).toBe('');
  }
});

const modos: fc.Arbitrary<Modo> = fc.constantFrom<Modo>(
  { lenguaje: 'c', llamada: 'tabla' },
  { lenguaje: 'c', llamada: 'funcion-en-el-objeto' },
  { lenguaje: 'c', llamada: 'directa' },
  { lenguaje: 'cpp', llamada: 'virtual' },
  { lenguaje: 'cpp', llamada: 'final' },
  { lenguaje: 'cpp', llamada: 'plantilla' },
  { lenguaje: 'cpp', llamada: 'function' },
  { lenguaje: 'java', llamada: 'virtual' },
  { lenguaje: 'java', llamada: 'final' },
  { lenguaje: 'rust', llamada: 'dyn' },
  { lenguaje: 'rust', llamada: 'generico' },
);

const figuras: fc.Arbitrary<Figura> = fc
  .record({
    tipo: fc.constantFrom(...TIPOS_DE_FIGURA),
    una: fc.integer({ min: 1, max: 999 }),
    otra: fc.integer({ min: 1, max: 999 }),
  })
  .map(({ tipo, una, otra }) => ({
    tipo,
    medidas: [una / 8, otra / 8].slice(0, FIGURAS[tipo].campos.length),
  }));

const configuraciones: fc.Arbitrary<Configuracion> = fc
  .record({
    primera: modos,
    otras: fc.array(modos, { maxLength: 3 }),
    figuras: fc.array(figuras, { maxLength: 8 }),
    operaciones: fc.integer({ min: 1, max: 4 }),
    familia: fc.constantFrom('forma' as const, 'forma-y-nombrado' as const, 'nombrado-y-forma' as const),
  })
  .map(({ primera, otras, ...resto }) => ({ ...resto, franjas: [primera, ...otras], ajuste: true }));

function terminar(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

describe('con cualquier lista de figuras', () => {
  test.prop([configuraciones])(
    'cada lenguaje suma las áreas exactas, y todos la misma suma',
    (configuracion) => {
      const { franjas } = terminar(configuracion);
      for (const { areas, suma, mundo } of franjas) {
        expect(areas).toEqual(mundo.visitas.map(areaEsperada));
        expect(suma).toBeCloseTo(
          mundo.visitas.reduce((total, visita) => total + areaEsperada(visita), 0),
          6,
        );
      }
    },
  );

  test.prop([configuraciones])(
    'la llamada cuesta lo mismo con todas las figuras de la lista',
    (configuracion) => {
      let estado = motor.iniciar(configuracion);
      const vistas = new Map<string, Set<string>>();
      while (motor.siguiente(estado) !== null) {
        ({ estado } = motor.reducir(estado, { tipo: 'llamada' }));
        // Una `std::function` lee una palabra más si la figura no le cabe dentro.
        const iguales = estado.franjas.filter(({ modo }) => modo.llamada !== 'function');
        for (const { id, llamada } of iguales) {
          const { lecturas, cadena, saltos } = llamada;
          vistas.set(id, (vistas.get(id) ?? new Set()).add(`${lecturas} ${cadena} ${saltos}`));
        }
      }
      for (const distintas of vistas.values()) expect(distintas.size).toBe(1);
    },
  );

  test.prop([configuraciones])('ningún bloque suelto pisa a otro', (configuracion) => {
    for (const { id, mundo } of motor.iniciar(configuracion).franjas) {
      const sueltos = mundo.bloques
        .filter(({ padre }) => padre === id)
        .toSorted((uno, otro) => uno.direccion - otro.direccion);
      sueltos.forEach(({ direccion, tamano }, posicion) => {
        const siguiente = sueltos[posicion + 1];
        if (siguiente !== undefined) {
          expect(direccion + Math.max(1, tamano)).toBeLessThanOrEqual(siguiente.direccion);
        }
      });
    }
  });

  test.prop([configuraciones])('ninguna palabra pisa a otra ni se sale de su bloque', (configuracion) => {
    for (const { mundo } of motor.iniciar(configuracion).franjas) {
      const palabras = mundo.palabras.toSorted((una, otra) => una.direccion - otra.direccion);
      palabras.forEach((palabra, posicion) => {
        const siguiente = palabras[posicion + 1];
        if (siguiente !== undefined) {
          expect(palabra.direccion + palabra.octetos.length).toBeLessThanOrEqual(siguiente.direccion);
        }
      });
    }
  });
});
