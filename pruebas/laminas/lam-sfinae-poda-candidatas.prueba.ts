/** Cada situación de la lámina acaba como acaba el programa con GCC y con Clang, y dice lo mismo que él. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { RELATOS } from '#contenido/laminas/lam-sfinae-poda-candidatas/relatos.ts';
import { comoAcaba, SITUACIONES } from '#contenido/laminas/lam-sfinae-poda-candidatas/situaciones.ts';
import type { Cual, Escrito, Situacion } from '#contenido/laminas/lam-sfinae-poda-candidatas/situaciones.ts';

const EJEMPLO = 'ejemplos/traits-y-sfinae/sfinae';
const { pasos } = z
  .object({
    pasos: z.array(
      z.object({ id: z.string(), codigoDeSalida: z.number(), salida: z.string(), errores: z.string() }),
    ),
  })
  .parse(JSON.parse(readFileSync(`${EJEMPLO}/resultados.json`, 'utf8')));

/** El paso del ejemplo en el que está compilada cada una. */
const COMPILADA: readonly (readonly [Cual, paso: string])[] = [
  ['un-siete', 'un-siete'],
  ['un-vector', 'vector'],
  ['dos-tipos', 'dos-tipos'],
  ['en-la-lista', 'en-la-lista'],
  ['en-lo-que-devuelve', 'en-lo-que-devuelve'],
  ['una-expresion', 'una-expresion'],
  ['privado', 'privado'],
  ['sin-otra', 'sin-otra'],
  ['en-el-cuerpo', 'en-el-cuerpo'],
  ['en-el-valor-por-defecto', 'por-defecto'],
  ['con-el-segundo', 'con-el-segundo'],
  ['uno-de-mas-adentro', 'envolver'],
  ['de-ocho-bytes', 'ocho-bytes'],
  ['la-caja-vacia', 'vacia'],
  ['la-condicion-antes', 'condicion'],
];

/** El código, sin espacios y sin `typename`, que en el dibujo no cabe. */
const apretado = (codigo: string): string => codigo.replaceAll(/typename|\s/g, '');
const PROGRAMA = apretado(readFileSync(`${EJEMPLO}/situaciones.cpp`, 'utf8'));
const conSuHueco = (dice: Escrito): string => (typeof dice === 'string' ? dice : dice.join('T'));

describe('las situaciones de «Un fallo que se perdona y otro que no»', () => {
  it('están compiladas todas', () => {
    expect(COMPILADA.map(([cual]) => cual)).toEqual(Object.keys(SITUACIONES));
  });

  it.each(COMPILADA.flatMap(([cual, paso]) => [paso, `${paso}-clang`].map((id) => [cual, id] as const)))(
    '«%s» acaba como el paso %s',
    (cual, id) => {
      const { codigoDeSalida, salida } = pasos.find((paso) => paso.id === id) ?? {};
      expect(codigoDeSalida).toBeDefined();
      expect(comoAcaba(SITUACIONES[cual])).toBe(codigoDeSalida === 0 ? salida?.trim() : 'no compila');
    },
  );

  it.each(COMPILADA)('lo que pone en «%s» está escrito así en el programa', (cual) => {
    const { declaracion, cuerpo, caja, tipos, otra }: Situacion = SITUACIONES[cual];
    for (const { dice } of declaracion) expect(PROGRAMA).toContain(apretado(conSuHueco(dice)));
    // El saludo lo escribe una macro, con su `std::` delante.
    if (!cuerpo.includes('println("la plantilla");'))
      expect(PROGRAMA).toContain(apretado(conSuHueco(cuerpo)));
    if (otra !== null) expect(PROGRAMA).toContain(`void${otra}`);
    if (caja?.pide) expect(PROGRAMA).toContain(apretado(caja.pide[0]).replace(tipos[0], 'T'));
  });

  it('los mensajes que se citan son los que han escrito los compiladores', () => {
    const escrito = pasos.map(({ errores }) => errores).join('\n');
    const citados = RELATOS['error']?.apartados
      .flatMap(({ parrafos }) => parrafos)
      .flatMap((parrafo) => [...parrafo.matchAll(/`([^`]+)`/g)].map(([, mensaje = '']) => mensaje))
      .filter((mensaje) => /[a-z] [a-z]/.test(mensaje));
    expect(citados?.length).toBeGreaterThan(3);
    for (const mensaje of citados ?? []) expect(escrito).toContain(mensaje);
  });
});
