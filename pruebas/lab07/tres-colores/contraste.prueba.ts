/**
 * El motor contra una máquina virtual de Java de verdad, con las historias de `historias.ts` y lo que
 * `contrastar.ts` guardó en `jvm.json`. Así se comprueba en cualquier máquina, aunque no tenga Java.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import { motorDeTresColores as motor } from '#dominio/laboratorios/lab07/tres-colores/motor.ts';
import type { Accion, Configuracion, Estado } from '#dominio/laboratorios/lab07/tres-colores/tipos.ts';
import { crearHistoria, RAICES, SEMILLA } from './historias.ts';

const jvm = z
  .object({ semilla: z.literal(SEMILLA), completas: z.array(z.string()), jovenes: z.array(z.string()) })
  .parse(JSON.parse(readFileSync(new URL('jvm.json', import.meta.url), 'utf8')));

const CELDAS = 2048;
const comun: Omit<Configuracion, 'algoritmo' | 'programa'> = {
  celdas: CELDAS,
  modo: 'parado',
  barrera: 'ninguna',
  objetos: [],
  raices: RAICES.map((nombre) => ({ nombre, tipo: 'estatica', objeto: null })),
};

const numeroDe = (id: string): number => Number(id.slice(1)) - 1;
const letra = (numero: number): string => String.fromCharCode(numero < 26 ? 97 + numero : 65 + numero - 26);

/** Lo que desaparece en cada recolección, escrito como lo escribe `Contraste.java`. */
const recogidos = ({ liberados, recolector: { ciclos } }: Estado): string =>
  Array.from({ length: ciclos }, (_, lugar) => {
    const suyos = liberados.filter(({ ciclo }) => ciclo === lugar + 1).map(({ id }) => numeroDe(id));
    return `${suyos
      .sort((uno, otro) => uno - otro)
      .map(letra)
      .join('')}.`;
  }).join('');

function terminar(
  configuracion: Configuracion,
  elegir: (cuantas: number) => number | null = () => null,
): Estado {
  let estado = motor.iniciar(configuracion);
  for (;;) {
    const posibles = motor.alternativas?.(estado) ?? [];
    const elegida = posibles.length < 2 ? null : elegir(posibles.length);
    const accion: Accion | null | undefined = elegida === null ? motor.siguiente(estado) : posibles[elegida];
    if (accion === null || accion === undefined) return estado;
    ({ estado } = motor.reducir(estado, accion));
  }
}

const cada = (
  respuestas: readonly string[],
  comprobar: (numero: number, respuesta: string) => boolean,
): number[] => respuestas.flatMap((respuesta, numero) => (comprobar(numero, respuesta) ? [] : [numero]));

describe('lo que recoge el motor y lo que recoge la JVM', () => {
  it('hay historias de sobra', () => {
    expect(jvm.completas.length).toBeGreaterThanOrEqual(2000);
    expect(jvm.jovenes).toHaveLength(jvm.completas.length);
  });

  it.each(['marcar-y-barrer', 'marcar-y-compactar', 'copiar'] as const)(
    '%s recoge en cada recolección lo mismo que System.gc() con el recolector en serie',
    (algoritmo) => {
      const distintas = cada(jvm.completas, (numero, respuesta) => {
        const final = terminar({ ...comun, algoritmo, ...crearHistoria(numero) });
        return recogidos(final) === respuesta;
      });
      expect(distintas).toEqual([]);
    },
  );

  it('una recolección joven recoge lo mismo que la de la JVM, y retiene lo mismo', () => {
    const generaciones = { eden: 512, superviviente: 256, umbral: 2, tarjeta: 128, barreraDeTarjetas: true };
    const distintas = cada(jvm.jovenes, (numero, respuesta) => {
      const final = terminar({ ...comun, algoritmo: 'generacional', generaciones, ...crearHistoria(numero) });
      return recogidos(final) === respuesta;
    });
    expect(distintas).toEqual([]);
  });

  it.each(['insercion', 'borrado'] as const)(
    'con la barrera de %s, el concurrente nunca recoge algo que la JVM conserve y acaba recogiendo lo mismo',
    (barrera) => {
      const distintas = cada(jvm.completas, (numero, respuesta) => {
        let azar = crearAzar(numero);
        const alAzar = (cuantas: number): number => {
          const tirada = tirarEntero(azar, 0, cuantas - 1);
          ({ azar } = tirada);
          return tirada.valor;
        };
        const final = terminar(
          { ...comun, algoritmo: 'marcar-y-barrer', modo: 'concurrente', barrera, ...crearHistoria(numero) },
          alAzar,
        );
        const limpio = motor.reducir(final, { tipo: 'completar' }).estado;
        const juntos = (texto: string): string => Array.from(texto.replaceAll('.', '')).sort().join('');
        return !final.liberados.some(({ enUso }) => enUso) && juntos(recogidos(limpio)) === juntos(respuesta);
      });
      expect(distintas).toEqual([]);
    },
  );
});
