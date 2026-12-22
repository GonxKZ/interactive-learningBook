/**
 * Las tablas que se tocan. Que lo escrito casa con la tabla impresa lo comprueba la construcción, en
 * `comprobarExplicacion`. Aquí se mira que un capítulo use cada tabla y que lo que se dice que ocurre esté,
 * línea por línea, en la salida guardada de su programa.
 */
import { globSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { papelesDe } from '#dominio/explicaciones/tabla.ts';
import type { Explicacion, TablaExplicada } from '#dominio/explicaciones/tabla.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta: string): string => readFileSync(`${raiz}${ruta}`, 'utf8');

const tiene = (valor: unknown, clave: string): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && clave in valor;
const esTabla = (valor: unknown): valor is TablaExplicada => tiene(valor, 'id') && tiene(valor, 'filas');

async function cargar(archivo: string): Promise<TablaExplicada> {
  const modulo: unknown = await import(`${raiz}contenido/tablas/${archivo}`);
  const tabla = tiene(modulo, 'default') ? modulo['default'] : null;
  if (!esTabla(tabla)) throw new TypeError(`${archivo} no exporta una tabla`);
  return tabla;
}

const explicaciones = (tabla: TablaExplicada): readonly Explicacion[] =>
  papelesDe(tabla).map(({ fila, celda }) => celda ?? fila);

const MAS_LARGO = 1100;

/** Lo que se lee en un papel, sin el título ni las fuentes. */
const letrasDe = ({ causa, cuando, despues, sinEllo, casos, relaciones }: Explicacion): number =>
  [
    ...[causa, cuando ?? '', sinEllo ?? ''],
    ...(despues ?? []),
    ...(casos ?? []).flatMap((caso) => [caso.cuando, caso.pasa, caso.visto?.linea ?? '']),
    ...(relaciones ?? []).map(({ explicacion }) => explicacion),
  ].join('').length;

/** Lo que escribió un ejemplo, línea por línea. */
function lineasDe(ejemplo: string): readonly string[] {
  const guardado: unknown = JSON.parse(leer(`ejemplos/${ejemplo}/resultados.json`));
  if (!tiene(guardado, 'pasos') || !Array.isArray(guardado['pasos'])) return [];
  return guardado['pasos'].flatMap((paso: unknown) =>
    tiene(paso, 'salida')
      ? `${String(paso['salida'])}\n${String(paso['errores'])}`.split('\n').map((linea) => linea.trim())
      : [],
  );
}

const { recursos } = await abrirBiblioteca();
const capitulos = globSync('contenido/v*/*.mdx', { cwd: raiz }).map(leer);

describe.each(readdirSync(`${raiz}contenido/tablas`))('%s', (archivo) => {
  it('se llama como su archivo y está impresa en un capítulo', async () => {
    const { id } = await cargar(archivo);
    expect(`${id}.ts`).toBe(archivo);
    expect(capitulos.filter((mdx) => mdx.includes(`<Comparativa id="${id}" `))).toHaveLength(1);
  });

  it('cada línea que se dice haber visto está entera en la salida de su programa', async () => {
    for (const { visto } of explicaciones(await cargar(archivo)).flatMap(({ casos }) => casos ?? [])) {
      if (visto !== null) expect(lineasDe(visto.ejemplo)).toContain(visto.linea);
    }
  });

  it('lo que no se ha ejecutado lo respalda una obra, o el texto dice que no se ha ejecutado', async () => {
    const enElAire = explicaciones(await cargar(archivo))
      .filter(({ citas }) => (citas ?? []).length === 0)
      .flatMap(({ casos }) => casos ?? [])
      .filter(({ visto, pasa }) => visto === null && !pasa.includes('ejecutado'));
    expect(enElAire).toEqual([]);
  });

  // Un papel más largo no cabe junto a su fila en una pantalla de 900 px de alto, y tapa media tabla.
  it(`ningún papel pasa de ${MAS_LARGO} caracteres`, async () => {
    const largos = papelesDe(await cargar(archivo))
      .map(({ clave, fila, celda }) => ({ clave, letras: letrasDe(celda ?? fila) }))
      .filter(({ letras }) => letras > MAS_LARGO);
    expect(largos).toEqual([]);
  });

  it('solo cita obras de la biblioteca', async () => {
    const citas = explicaciones(await cargar(archivo)).flatMap(({ citas: suyas }) => suyas ?? []);
    expect(citas.filter(({ recurso }) => !recursos.has(recurso))).toEqual([]);
  });
});
