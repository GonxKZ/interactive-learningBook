import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  alternativas,
  buscar,
  comoVa,
  iniciar,
  losDatos,
  losInstantes,
  quienVaDelante,
  reducir,
  vaDelante,
} from './busqueda.ts';
import type { Estado } from './busqueda.ts';
import { corta, leerHistoria } from './historia.ts';
import type { Operacion } from './historia.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/limites-de-lo-distribuido/historias/resultados.json', 'utf8')),
);
const impreso = (id: string): string => pasos.find((paso) => paso.id === id)?.salida ?? '';

function deTexto(texto: string): readonly Operacion[] {
  const historia = leerHistoria(texto);
  if ('error' in historia) throw new Error(historia.error);
  return historia;
}
const con = (texto: string, conReloj = true): Estado => buscar({ texto, historia: deTexto(texto), conReloj });

/** Las historias que imprime un programa, cada una con el título encima y la respuesta debajo. */
const bloques = (id: string) =>
  impreso(id)
    .trimEnd()
    .split(/\n\n+/)
    .map((bloque) => {
      const lineas = bloque.split('\n');
      return { titulo: lineas[0] ?? '', texto: lineas.slice(1, -1).join('\n'), dice: lineas.at(-1) ?? '' };
    });

describe('lo que dice de las historias del capítulo', () => {
  it.each(bloques('lineal'))('$titulo', ({ texto, dice }) => {
    const estado = con(texto);
    const orden = estado.puestas.flatMap((cual) => {
      const operacion = estado.historia[cual];
      return operacion === undefined
        ? []
        : [`${operacion.quien.toLocaleLowerCase('es')} ${corta(operacion)}`];
    });
    expect(dice.trim()).toBe(`→ ${orden.length === 0 ? 'no hay ningún orden' : orden.join(', ')}`);
  });

  it.each(bloques('modelos'))('$titulo, con el reloj y sin él', ({ texto, dice }) => {
    const si = (estado: Estado): string => (estado.hayOrden === true ? 'sí' : 'no');
    expect(dice).toContain(`linealizable: ${si(con(texto))}   secuencial: ${si(con(texto, false))} `);
  });

  it('prueba las mismas situaciones que el programa cuando no hay ningún orden', () => {
    for (const escriben of [2, 4, 6]) {
      const escrituras = Array.from({ length: escriben }, (_, i): Operacion => ({
        quien: String(i),
        pide: 0,
        recibe: 9,
        que: 'escribe',
        dato: 'x',
        valor: i + 1,
      }));
      const lee: Operacion = { quien: 'lee', pide: 10, recibe: 11, que: 'lee', dato: 'x', valor: 99 };
      const estado = buscar({ texto: '', historia: [...escrituras, lee], conReloj: true });
      expect(estado.hayOrden).toBe(false);
      expect(impreso('cuesta')).toMatch(new RegExp(`^ +${escriben} +\\d+ +${estado.situaciones}$`, 'm'));
    }
  });
});

it('cuando no hay ningún orden se queda a la vista la razón', () => {
  const estado = con('ana  x=1----------------\nbea     x?1--\ncaro           x?0--');
  expect(estado.hayOrden).toBe(false);
  // Ni Ana ni Bea pueden ser la primera, y Caro va detrás de Bea.
  expect([0, 1, 2].map((cual) => comoVa(estado, cual))).toEqual(['descartada', 'descartada', 'va-detras']);
  expect(quienVaDelante(estado, 2)?.quien).toBe('Bea');
});

describe('quien lee puede elegir', () => {
  const inicial = (): Estado => {
    const texto = 'ana  x=1-------\nbea     x?0--';
    return iniciar({ texto, historia: deTexto(texto), conReloj: true });
  };
  it('si pone antes la escritura, la lectura ya no cuadra y hay que volver', () => {
    const conAna = reducir(inicial(), { tipo: 'pon', cual: 0 }).estado;
    const { estado, sucesos } = reducir(conAna, { tipo: 'pon', cual: 1 });
    expect(sucesos).toMatchObject([{ tipo: 'no-cuadra', hay: 1 }]);
    expect(alternativas(estado)).toEqual([{ tipo: 'quita' }]);
    expect(reducir(estado, { tipo: 'quita' }).sucesos).toMatchObject([{ tipo: 'atras', sinSalida: true }]);
  });
  it('quitarla porque sí no la descarta', () => {
    const quitada = reducir(reducir(inicial(), { tipo: 'pon', cual: 1 }).estado, { tipo: 'quita' });
    expect(quitada.sucesos).toMatchObject([{ tipo: 'atras', sinSalida: false }]);
    expect(alternativas(quitada.estado)).toHaveLength(2);
  });
  it('no deja poner una que va detrás de otra que falta', () => {
    const texto = 'ana  x=1--\nbea         x?1--';
    const estado = iniciar({ texto, historia: deTexto(texto), conReloj: true });
    expect(reducir(estado, { tipo: 'pon', cual: 1 }).sucesos).toMatchObject([
      { tipo: 'va-detras', operacion: { quien: 'Bea' }, de: { quien: 'Ana' } },
    ]);
  });
});

describe('leer lo que se escribe', () => {
  it.each([
    ['', 'No hay ninguna operación'],
    ['ana  x1--', '«x1--» no se entiende'],
    ['ana  x=1', '«x=1» no se entiende'],
    ['lucia x=1--', 'cuatro letras'],
    ['  ana  x=1--', 'delante de «ana» sobra sitio'],
    ['ana  x=12--', 'una sola cifra'],
    ['ana  X=1--', 'una letra minúscula'],
    ['ana x=1--', 'sexta letra'],
    ['ana  x=1--\nana  x=2--', 'dos líneas de Ana'],
    ['ana  x=1--\nbea  x=1--\ncaro x=1--\ndani x=1--\neva  x=1--', 'cuatro personas'],
    [`ana  x=1${'-'.repeat(40)}`, 'se sale por la derecha'],
    ['ana  x=1- x=1- x=1- x=1-\nbea  x=1- x=1- x=1-', 'aquí hay 7'],
    ['ana  x=1- y=1- z=1- t=1-', 'tres datos'],
  ])('%j', (texto, porque) => {
    const leida = leerHistoria(texto);
    expect('error' in leida ? leida.error.toLocaleLowerCase('es') : '').toContain(
      porque.toLocaleLowerCase('es'),
    );
  });
});

/* — Con cualquier historia ————————————————————————————————————————————————————————— */

const NOMBRES = ['Ana', 'Bea', 'Caro', 'Dani'] as const;
/** Hasta cuatro personas, cada una con lo suyo separado, sobre dos datos. */
const historias: fc.Arbitrary<readonly Operacion[]> = fc
  .array(
    fc.array(
      fc.record({
        espera: fc.integer({ min: 0, max: 6 }),
        dura: fc.integer({ min: 3, max: 9 }),
        que: fc.constantFrom('escribe' as const, 'lee' as const),
        dato: fc.constantFrom('x', 'y'),
        valor: fc.integer({ min: 0, max: 2 }),
      }),
      { minLength: 1, maxLength: 2 },
    ),
    { minLength: 1, maxLength: 3 },
  )
  .map((personas) =>
    personas.flatMap((suyas, persona) => {
      let ahora = 0;
      return suyas.map(({ espera, dura, ...resto }): Operacion => {
        const pide = ahora + espera;
        ahora = pide + dura + 2;
        return { quien: NOMBRES[persona] ?? 'Ana', pide, recibe: pide + dura, ...resto };
      });
    }),
  );

function permutaciones(cuantas: number): readonly (readonly number[])[] {
  if (cuantas === 0) return [[]];
  return permutaciones(cuantas - 1).flatMap((orden) =>
    Array.from({ length: cuantas }, (_, sitio) => orden.toSpliced(sitio, 0, cuantas - 1)),
  );
}
/** Mirándolos todos, sin saltarse ninguno. */
const alguno = (historia: readonly Operacion[], conReloj: boolean): boolean =>
  permutaciones(historia.length).some((orden) => {
    const puestas = orden.flatMap((cual) => historia[cual] ?? []);
    const enSuSitio = puestas.every((una, i) =>
      puestas.slice(i + 1).every((otra) => !vaDelante(otra, una, conReloj)),
    );
    return (
      enSuSitio &&
      puestas.every(
        ({ que, dato, valor }, i) =>
          que === 'escribe' ||
          (puestas.slice(0, i).findLast((otra) => otra.que === 'escribe' && otra.dato === dato)?.valor ??
            0) === valor,
      )
    );
  });

test.prop([historias, fc.boolean()])('dice lo mismo que mirar todos los órdenes', (historia, conReloj) => {
  expect(buscar({ texto: '', historia, conReloj }).hayOrden).toBe(alguno(historia, conReloj));
});

test.prop([historias])('cada instante cae entre que sale y que se contesta, y van seguidos', (historia) => {
  const estado = buscar({ texto: '', historia, conReloj: true });
  const instantes = losInstantes(estado);
  instantes.forEach((instante, i) => {
    const operacion = historia[estado.puestas[i] ?? -1];
    expect(instante).toBeGreaterThanOrEqual(operacion?.pide ?? Infinity);
    // La respuesta llega al acabar la última letra de su barra.
    expect(instante).toBeLessThan((operacion?.recibe ?? -Infinity) + 1);
    if (i > 0) expect(instante).toBeGreaterThan(instantes[i - 1] ?? Infinity);
  });
  expect(Object.keys(losDatos(estado)).length).toBeGreaterThan(0);
});
