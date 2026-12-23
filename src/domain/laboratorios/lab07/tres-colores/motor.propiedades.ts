import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { concurrente, grafoAlFinal, sembrar, semillas, vivosDe } from './_pruebas/referencia.ts';
import type { Grafo } from './_pruebas/referencia.ts';
import { mesaDeTresColores } from './mesa.ts';
import { motorDeTresColores as motor } from './motor.ts';
import type { Accion, Algoritmo, Configuracion, Estado, Instruccion } from './tipos.ts';

const nombre = fc.constantFrom('a', 'b', 'c', 'd', 'v', 'y', 'zz', 'A');
const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.record({
    tipo: fc.constant('crear' as const),
    raiz: fc.constantFrom('x', 'y', 't', 'nada'),
    tamano: fc.constantFrom(-1, 1, 3, 13, 40, 1000, 2.5),
    campos: fc.constantFrom(-1, 0, 2, 3),
  }),
  fc.record({
    tipo: fc.constant('crear' as const),
    raiz: fc.constant('x'),
    tamano: fc.constant(3),
    campos: fc.constant(1),
    id: nombre,
  }),
  fc.record({
    tipo: fc.constant('enlazar' as const),
    objeto: nombre,
    campo: fc.constantFrom(0, 1, 2, -1),
    hacia: fc.option(nombre),
  }),
  fc.record({
    tipo: fc.constant('apuntar' as const),
    raiz: fc.constantFrom('x', 'y', 'nada'),
    hacia: fc.option(nombre),
  }),
  fc.record({ tipo: fc.constant('usar' as const), objeto: nombre }),
  fc.constant({ tipo: 'recolectar' as const }),
);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: instruccion.map((suya) => ({ tipo: 'instruccion', instruccion: suya }) as const) },
  fc.constantFrom<Accion>(
    { tipo: 'completar' },
    { tipo: 'avanzar', quien: 'programa' },
    { tipo: 'avanzar', quien: 'recolector' },
    { tipo: 'cambiar-barrera', barrera: 'ninguna' },
    { tipo: 'cambiar-barrera', barrera: 'insercion' },
    { tipo: 'cambiar-barrera', barrera: 'borrado' },
    { tipo: 'cambiar-modo', modo: 'parado' },
    { tipo: 'cambiar-modo', modo: 'concurrente' },
    { tipo: 'cambiar-tarjetas', activa: false },
    { tipo: 'cambiar-tarjetas', activa: true },
    { tipo: 'cambiar-compactacion', activa: true },
    { tipo: 'cambiar-compactacion', activa: false },
  ),
);

describe('lo que trae el lector', () => {
  probarAccionesDelLector(mesaDeTresColores, accion, { historias: 60 });
});

/** El montón contado por nombres, para compararlo con la referencia. */
function porNombres({ objetos, raices }: Estado): Grafo {
  const quien = (dir: number | null): string | null => objetos.find((uno) => uno.dir === dir)?.id ?? null;
  return {
    campos: new Map(objetos.map(({ id, campos }) => [id, campos.map(quien)])),
    raices: new Map(raices.map(({ nombre: raiz, dir }) => [raiz, quien(dir)])),
  };
}

const ordenados = (cosas: readonly { readonly id: string }[]): readonly string[] =>
  cosas.map(({ id }) => id).sort();

/** Avanza eligiendo con los números que se dan y, cuando se acaban, como el piloto. */
function terminar(configuracion: Configuracion, elecciones: readonly number[]): Estado {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; ; paso += 1) {
    const posibles = motor.alternativas?.(estado) ?? [];
    const elegida = posibles[(elecciones[paso] ?? 0) % Math.max(posibles.length, 1)];
    const siguiente = paso < elecciones.length ? elegida : motor.siguiente(estado);
    if (siguiente === undefined || siguiente === null) return estado;
    ({ estado } = motor.reducir(estado, siguiente));
  }
}

const orden = fc.array(fc.nat({ max: 1 }), { maxLength: 40 });

describe('con una barrera puesta', () => {
  test.prop([semillas(8), orden, fc.constantFrom('insercion', 'borrado'), fc.boolean()], {
    numRuns: casos(400),
  })(
    'el recolector concurrente no libera nada que el programa alcance, y en el ciclo siguiente no se deja nada',
    (semilla, elecciones, barrera, compacta) => {
      const configuracion = concurrente(semilla, barrera, compacta);
      const esperado = grafoAlFinal(configuracion);
      const acabado = terminar(configuracion, elecciones);
      expect(acabado.programa.fallo).toBeNull();
      expect(ordenados(acabado.objetos)).toEqual(expect.arrayContaining([...vivosDe(esperado)]));

      const limpio = motor.reducir(acabado, { tipo: 'completar' }).estado;
      expect(ordenados(limpio.objetos)).toEqual(vivosDe(esperado));
      expect(vivosDe(porNombres(limpio))).toEqual(vivosDe(esperado));
      for (const id of vivosDe(esperado)) {
        expect(porNombres(limpio).campos.get(id)).toEqual(esperado.campos.get(id));
      }
    },
  );
});

/** Todas las intercalaciones, no unas cuantas al azar. */
function todosLosFinales(configuracion: Configuracion): readonly Estado[] {
  const vistos = new Set<string>();
  const finales: Estado[] = [];
  const pendientes = [motor.iniciar(configuracion)];
  for (let estado = pendientes.pop(); estado !== undefined; estado = pendientes.pop()) {
    const clave = JSON.stringify(estado);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const posibles = motor.alternativas?.(estado) ?? [];
    if (posibles.length === 0) finales.push(estado);
    for (const posible of posibles) pendientes.push(motor.reducir(estado, posible).estado);
  }
  return finales;
}

const seHaPerdidoAlgo = ({ liberados }: Estado): boolean => liberados.some(({ enUso }) => enUso);

describe('recorriendo todas las intercalaciones de un programa pequeño', () => {
  test.prop([semillas(4), fc.constantFrom('insercion', 'borrado')], { numRuns: casos(60) })(
    'ninguna pierde nada si hay barrera',
    (semilla, barrera) => {
      expect(todosLosFinales(concurrente(semilla, barrera)).filter(seHaPerdidoAlgo)).toEqual([]);
    },
  );
});

const jovenes = { eden: 14, superviviente: 6, umbral: 2, tarjeta: 4, barreraDeTarjetas: true };

describe('los cuatro recolectores con el programa parado', () => {
  test.prop([semillas(12), fc.constantFrom<Algoritmo>('marcar-y-barrer', 'marcar-y-compactar', 'copiar')], {
    numRuns: casos(300),
  })('dejan justo lo que el programa alcanza, con los mismos punteros', (semilla, algoritmo) => {
    const configuracion: Configuracion = {
      celdas: 128,
      algoritmo,
      modo: 'parado',
      barrera: 'ninguna',
      ...sembrar(semilla),
    };
    const esperado = grafoAlFinal(configuracion);
    const limpio = motor.reducir(terminar(configuracion, []), { tipo: 'completar' }).estado;
    expect(ordenados(limpio.objetos)).toEqual(vivosDe(esperado));
    for (const [id, campos] of porNombres(limpio).campos) expect(campos).toEqual(esperado.campos.get(id));
    expect(porNombres(limpio).raices).toEqual(esperado.raices);
  });

  test.prop([semillas(20)], { numRuns: casos(300) })(
    'por generaciones no se pierde nada que se alcance, aunque quede basura en la vieja',
    (semilla) => {
      const { objetos, raices, programa } = sembrar(semilla);
      const configuracion: Configuracion = {
        celdas: 160,
        algoritmo: 'generacional',
        modo: 'parado',
        barrera: 'ninguna',
        generaciones: jovenes,
        objetos: objetos.map((objeto) => ({ ...objeto, vieja: true })),
        raices,
        programa,
      };
      const esperado = grafoAlFinal(configuracion);
      const final = motor.reducir(terminar(configuracion, []), { tipo: 'completar' }).estado;
      expect(final.programa.fallo).toBeNull();
      const quedan = porNombres(final);
      for (const id of vivosDe(esperado)) expect(quedan.campos.get(id)).toEqual(esperado.campos.get(id));
      expect(final.liberados.filter(({ id }) => vivosDe(esperado).includes(id))).toEqual([]);
    },
  );
});
