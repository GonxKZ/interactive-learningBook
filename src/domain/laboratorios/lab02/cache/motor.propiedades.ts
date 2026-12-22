import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { ESCRITURAS, INCLUSIONES, REEMPLAZOS, defectosDeConfiguracion } from '../comun/cache.ts';
import type { ConfiguracionDeCache, Nivel, NivelDeAbajo } from '../comun/cache.ts';
import { copiaDe, datosPorLinea } from './datos.ts';
import { mesaDeCache } from './mesa.ts';
import { direccionesDe, motorDeCache } from './motor.ts';
import { circuloAlAzar, prepararPrograma } from './programas.ts';
import type { Programa } from './programas.ts';
import type { AccionDeMesa, ConfiguracionDeMesa, EstadoDeMesa } from './tipos.ts';

const potencia = (desde: number, hasta: number): fc.Arbitrary<number> =>
  fc.integer({ min: desde, max: hasta }).map((exponente) => 2 ** exponente);

const programa: fc.Arbitrary<Programa> = fc.oneof(
  fc.record({
    tipo: fc.constant('sumar-matriz' as const),
    orden: fc.constantFrom('filas' as const, 'columnas' as const),
    filas: fc.integer({ min: 1, max: 5 }),
    columnas: fc.integer({ min: 1, max: 9 }),
  }),
  fc.record({
    tipo: fc.constant('sumar-a-saltos' as const),
    elementos: fc.constant(30),
    salto: fc.integer({ min: 1, max: 9 }),
  }),
  fc.record({
    tipo: fc.constant('sumar-uno-de-cada' as const),
    elementos: fc.constant(48),
    cada: fc.integer({ min: 1, max: 20 }),
  }),
  fc.record({
    tipo: fc.constant('sumar-al-azar' as const),
    elementos: fc.constant(40),
    lecturas: fc.constant(30),
    semilla: fc.nat(),
  }),
  fc.record({
    tipo: fc.constant('seguir-punteros' as const),
    nodos: fc.integer({ min: 2, max: 20 }),
    bytesPorNodo: potencia(3, 6),
    semilla: fc.nat(),
  }),
  fc.record({ tipo: fc.constant('acumular' as const), elementos: fc.integer({ min: 1, max: 12 }) }),
  fc.record({
    tipo: fc.constant('multiplicar' as const),
    lado: fc.constant(4),
    bloque: fc.constantFrom(null, 1, 2, 4),
  }),
  fc.record({
    tipo: fc.constant('transponer' as const),
    lado: fc.constant(4),
    bloque: fc.constantFrom(null, 1, 2),
  }),
);

const nivel = (nombre: string, bytesPorLinea: number): fc.Arbitrary<Nivel> =>
  fc
    .record({
      vias: potencia(0, 2),
      conjuntos: potencia(0, 2),
      reemplazo: fc.constantFrom(...REEMPLAZOS),
      escritura: fc.constantFrom(...ESCRITURAS),
      reservaEnEscritura: fc.boolean(),
    })
    .map(({ conjuntos, vias, ...resto }) => ({
      ...resto,
      nombre,
      vias,
      bytesPorLinea,
      bytes: vias * conjuntos * bytesPorLinea,
    }));

const cache: fc.Arbitrary<ConfiguracionDeCache> = potencia(3, 6).chain((bytesPorLinea) => {
  const deAbajo = (nombre: string): fc.Arbitrary<NivelDeAbajo> =>
    fc
      .tuple(nivel(nombre, bytesPorLinea), fc.constantFrom(...INCLUSIONES))
      .map(([base, inclusion]) => ({ ...base, inclusion }));
  return fc
    .tuple(
      nivel('L1d', bytesPorLinea),
      fc.oneof(fc.constant([]), fc.tuple(deAbajo('L2')), fc.tuple(deAbajo('L2'), deAbajo('L3'))),
      fc.nat(),
    )
    .map(([primero, debajo, semilla]): ConfiguracionDeCache => ({ niveles: [primero, ...debajo], semilla }))
    .filter((una) => defectosDeConfiguracion(una).length === 0);
});

const configuracion: fc.Arbitrary<ConfiguracionDeMesa> = fc.tuple(cache, programa).map(([una, uno]) => ({
  carriles: [{ nombre: 'Programa', cache: una, programa: uno }],
  ritmo: 'movimiento',
  latencias: [4, 14, ...Array.from({ length: una.niveles.length - 1 }, (_, i) => 50 * (i + 1))],
  gemela: true,
}));

/** Acciones que el lector puede hacer donde quiera, también donde no hay nada. */
const deLector: fc.Arbitrary<AccionDeMesa> = fc.oneof(
  fc.record({
    tipo: fc.constant('leer' as const),
    carril: fc.constant(0),
    direccion: fc.integer({ min: -1, max: 600 }),
  }),
  fc.record({
    tipo: fc.constant('escribir' as const),
    carril: fc.constant(0),
    direccion: fc.integer({ min: -1, max: 600 }),
    valor: fc.integer({ min: -999, max: 999 }),
  }),
);
const cualquiera: fc.Arbitrary<AccionDeMesa> = fc.oneof(
  { weight: 5, arbitrary: fc.constant<AccionDeMesa>({ tipo: 'movimiento' }) },
  { weight: 3, arbitrary: fc.constant<AccionDeMesa>({ tipo: 'acceso' }) },
  { weight: 1, arbitrary: fc.constant<AccionDeMesa>({ tipo: 'vuelta' }) },
  { weight: 3, arbitrary: deLector },
);

const aplicarTodas = (inicial: EstadoDeMesa, acciones: readonly AccionDeMesa[]): EstadoDeMesa =>
  acciones.reduce((estado, accion) => motorDeCache.reducir(estado, accion).estado, inicial);

function hastaElFinal(una: ConfiguracionDeMesa): EstadoDeMesa {
  let estado = motorDeCache.iniciar(una);
  for (
    let accion = motorDeCache.siguiente(estado);
    accion !== null;
    accion = motorDeCache.siguiente(estado)
  ) {
    estado = motorDeCache.reducir(estado, accion).estado;
  }
  return estado;
}

describe('con cualquier caché y cualquier programa', () => {
  test.prop([configuracion, fc.array(cualquiera, { maxLength: 60 })])(
    'se cumplen todos los invariantes, también con escrituras del lector',
    (una, acciones) => {
      let estado = motorDeCache.iniciar(una);
      for (const accion of acciones) {
        estado = motorDeCache.reducir(estado, accion).estado;
        for (const { nombre, seCumple } of motorDeCache.invariantes) {
          expect(seCumple(estado), nombre).toBe(true);
        }
      }
    },
  );

  test.prop([configuracion, fc.array(cualquiera, { maxLength: 60 })])(
    'una línea que se olvida la tiene igual el sitio que dice la frase',
    (una, acciones) => {
      const [{ cache: suya }] = una.carriles;
      let estado = motorDeCache.iniciar(una);
      for (const accion of acciones) {
        const antes = estado.carriles[0]?.datos;
        const transicion = motorDeCache.reducir(estado, accion);
        estado = transicion.estado;
        for (const { texto } of transicion.sucesos) {
          const partes = /línea (\d+) sale de la (\S+)\. Basta con olvidarla, porque la (\S+) tiene/u.exec(
            texto,
          );
          if (partes === null || antes === undefined) continue;
          const linea = Number(partes[1]);
          const nivelDe = (nombre: string | undefined): number =>
            suya.niveles.findIndex((uno) => uno.nombre === nombre);
          const sale = copiaDe(antes, nivelDe(partes[2]), linea)?.valores;
          expect(sale).toBeDefined();
          const celdas = datosPorLinea(
            prepararPrograma(una.carriles[0].programa),
            suya.niveles[0].bytesPorLinea,
          );
          expect(sale).toEqual(
            partes[3] === 'memoria'
              ? (celdas.get(linea) ?? []).map((celda) => antes.memoria[celda])
              : copiaDe(antes, nivelDe(partes[3]), linea)?.valores,
          );
        }
      }
    },
  );

  test.prop([configuracion, fc.array(cualquiera, { maxLength: 60 })])(
    'al leer, la línea sube a la caché que dice la pieza de la que sale',
    (una, acciones) => {
      const entrega = (estado: EstadoDeMesa, desde: number | 'memoria'): IdPieza | undefined =>
        motorDeCache
          .examinar(estado, desde === 'memoria' ? 'memoria' : `nivel-${desde + 1}`)
          ?.relaciones.find(({ tipo }) => tipo === 'alimenta')?.hacia;
      let estado = motorDeCache.iniciar({ ...una, ritmo: 'acceso' });
      for (const accion of acciones) {
        const { estado: despues, sucesos } = motorDeCache.reducir(estado, accion);
        for (const suceso of sucesos) {
          // Una escritura que no reserva sitio en la primera caché se queda en la segunda, aunque sea exclusiva.
          if (suceso.tipo !== 'acceso' || despues.carriles[0]?.ultimo?.peticion.tipo !== 'lectura') continue;
          const sube = suceso.movimientos.find(
            (movimiento) =>
              movimiento.tipo === 'relleno' &&
              (movimiento.desde === 'memoria' || movimiento.desde > movimiento.nivel),
          );
          if (sube?.tipo === 'relleno') expect(entrega(estado, sube.desde)).toBe(`nivel-${sube.nivel + 1}`);
        }
        estado = despues;
      }
    },
  );

  // Son tres historias enteras por cada caso, y en la más lenta se da un paso por cada movimiento.
  test.prop([configuracion], { numRuns: 8 })(
    'da el mismo final paso a paso, acceso a acceso y vuelta a vuelta',
    (una) => {
      const [pasos, accesos, vueltas] = (['movimiento', 'acceso', 'vuelta'] as const).map(
        (ritmo) => hastaElFinal({ ...una, ritmo }).carriles,
      );
      expect(accesos).toEqual(pasos);
      expect(vueltas).toEqual(pasos);
    },
    60_000,
  );

  test.prop([configuracion, configuracion], { numRuns: 40 })(
    'el resultado del programa no depende de la caché',
    (una, otra) => {
      const con = ({ carriles: [{ cache: suya }] }: ConfiguracionDeMesa): ConfiguracionDeMesa => ({
        ...una,
        latencias: [1, 1, ...suya.niveles.slice(1).map(() => 1)],
        carriles: [{ ...una.carriles[0], cache: suya }],
        ritmo: 'vuelta',
      });
      const [esta, aquella] = [con(una), con(otra)].map((cual) => hastaElFinal(cual).carriles[0]);
      expect(aquella?.escrito).toEqual(esta?.escrito);
      expect([aquella?.suma, aquella?.guardado]).toEqual([esta?.suma, esta?.guardado]);
    },
  );

  test.prop([configuracion, fc.array(cualquiera, { maxLength: 30 })])(
    'toda dirección que admite la mesa se puede leer, y la siguiente a la última no',
    (una, acciones) => {
      const estado = aplicarTodas(motorDeCache.iniciar({ ...una, ritmo: 'acceso' }), [
        ...acciones,
        { tipo: 'acceso' },
      ]);
      const tope = direccionesDe(una.carriles[0]);
      const enReposo =
        estado.carriles[0]?.enCurso === null ? estado : aplicarTodas(estado, [{ tipo: 'acceso' }]);
      const leer = (direccion: number): string | undefined =>
        motorDeCache.reducir(enReposo, { tipo: 'leer', carril: 0, direccion }).sucesos[0]?.tipo;
      expect(leer(tope - 1)).toBe('acceso');
      expect(leer(tope)).toBe('no-procede');
    },
  );
});

describe('los programas', () => {
  test.prop([programa])('no se salen de sus datos ni de su código, y cada vuelta tiene su tarea', (uno) => {
    const { celdas, pasos, codigo, tareas, bytes } = prepararPrograma(uno);
    expect(pasos.length).toBeGreaterThan(0);
    for (const { acceso, celda, linea, vuelta } of pasos) {
      expect(acceso).toMatchObject({ direccion: celdas[celda]?.direccion, bytes: celdas[celda]?.bytes });
      expect(acceso.direccion + acceso.bytes).toBeLessThanOrEqual(bytes);
      expect(codigo[linea]).toBeDefined();
      expect(tareas[vuelta]).toBeDefined();
    }
    expect(new Set(pasos.map(({ vuelta }) => vuelta)).size).toBe(tareas.length);
  });

  test.prop([fc.integer({ min: 1, max: 60 }), fc.nat()])(
    'el círculo de punteros pasa por todos los nodos',
    (nodos, semilla) => {
      const siguiente = circuloAlAzar(nodos, semilla);
      const visitados = new Set<number>();
      let nodo = 0;
      while (!visitados.has(nodo)) {
        visitados.add(nodo);
        nodo = siguiente[nodo] ?? 0;
      }
      expect(visitados.size).toBe(nodos);
      expect(nodo).toBe(0);
    },
  );
});

probarAccionesDelLector(mesaDeCache, deLector, { historias: 25 });
