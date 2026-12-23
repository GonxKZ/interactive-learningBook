/** Los números de «Cinco arquitecturas para el mismo problema», sacados de lo que imprimen sus programas. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import formas from '../contenido/laminas/lam-cinco-formas-en-memoria/lamina.ts';
import { COSTURAS } from '#dominio/laboratorios/lab10/arquitecturas/costuras.ts';

const salida = async (ejemplo: string): Promise<string> =>
  (await readFile(`ejemplos/cinco-arquitecturas/${ejemplo}/resultados.json`, 'utf8'))
    .replaceAll('\\n', '\n')
    .replaceAll('"salida": "', '\n');

const capitulo = (): Promise<string> => readFile('contenido/v7/cinco-arquitecturas.mdx', 'utf8');

/** Los números de la primera fila que empieza así. */
const fila = (texto: string, nombre: string): readonly number[] => {
  const encontrada = texto.split('\n').find((linea) => linea.trim().startsWith(nombre)) ?? '';
  return [
    ...encontrada
      .trim()
      .slice(nombre.length)
      .matchAll(/\d+(?:[.,]\d+)?/gu),
  ].map(([n]) => Number(n.replace(',', '.')));
};

/** Los tiempos de una forma, por cantidad de partículas. */
const tiempos = async (nombre: string) => {
  const [mil = NaN, diezMil = NaN, cienMil = NaN, millon = NaN] = fila(
    (await salida('reloj')).split('por turnos')[0] ?? '',
    nombre,
  );
  return { mil, diezMil, cienMil, millon };
};

it('lo que pide cada programa es lo que dice el texto', async () => {
  const pecera = await salida('pecera');
  const texto = await capitulo();
  const [peticiones, bytes, instrucciones, porTabla] = fila(pecera, 'objetos  ');
  expect([peticiones, bytes, porTabla]).toEqual([6001, 66.7, 1]);
  expect(texto).toContain('son 6001 peticiones');
  expect(texto).toContain('gastan 66,7 bytes');
  const [arrays, suyos, menos, ninguna, media] = fila(pecera, 'un array por campo');
  expect([arrays, suyos, ninguna, media]).toEqual([33, 49.3, 0, 0.44]);
  expect(texto).toContain('33 peticiones');
  const todas = [instrucciones, menos, ...['tabla en C', 'variant', 'ECS'].map((f) => fila(pecera, f)[2])];
  expect(Math.min(...todas.map(Number))).toBe(40);
  expect(Math.max(...todas.map(Number))).toBe(64);
  expect(fila(pecera, 'variant')[3]).toBe(0);
});

it('de los trece olvidos el compilador ve cinco', async () => {
  const olvidos = (await salida('pecera')).split('\n').filter((linea) => /  (?:no )?compila/u.test(linea));
  expect(olvidos).toHaveLength(13);
  expect(olvidos.filter((linea) => linea.includes('no compila'))).toHaveLength(5);
  expect(olvidos.filter((linea) => linea.includes('otras partículas'))).toHaveLength(7);
});

it('la tabla de la cuarta clase usa las cuentas del laboratorio', async () => {
  const texto = await capitulo();
  const filas = [
    ['Objetos', 'objetos'],
    ['Tabla de funciones', 'tabla'],
    ['`std::variant`', 'variante'],
    ['Array por campo', 'campos'],
    ['ECS', 'ecs'],
  ] as const;
  for (const [nombre, programa] of filas) {
    const { lineas, sitios } = COSTURAS[programa];
    expect(fila(texto, `| ${nombre} `).slice(0, 2)).toEqual([lineas, sitios]);
  }
});

it('las veces que se dicen salen de dividir los tiempos medidos', async () => {
  const objetos = await tiempos('objetos  ');
  const barajados = await tiempos('objetos barajados');
  const variante = await tiempos('variant');
  const juntas = [await tiempos('un array por campo'), await tiempos('ECS')];
  const mezcladas = [objetos, await tiempos('tabla de funciones'), variante];
  // «unas tres veces», «más del doble», «entre dos y cuatro» y «unas diez».
  expect(objetos.cienMil / (juntas[0]?.cienMil ?? NaN)).toBeGreaterThan(2.5);
  expect(objetos.cienMil / (juntas[0]?.cienMil ?? NaN)).toBeLessThan(3.5);
  for (const una of mezcladas)
    for (const otra of juntas) {
      expect(una.cienMil / otra.cienMil).toBeGreaterThan(2);
      expect(una.cienMil / otra.cienMil).toBeLessThan(4);
      expect(barajados.cienMil / otra.cienMil).toBeGreaterThan(8);
      expect(barajados.cienMil / otra.cienMil).toBeLessThan(12);
    }
  // «casi el doble», y con mil, los barajados tardan lo que los otros y veinte millonésimas entre todos.
  expect(variante.cienMil / variante.diezMil).toBeGreaterThan(1.7);
  expect(barajados.mil / objetos.mil).toBeLessThan(1.15);
  expect(Math.round(barajados.mil / 5) * 5).toBe(20);
});

it('los trozos de la lámina empiezan donde los pone el compilador', async () => {
  const sitios = await salida('formas');
  const de = (id: string) => formas.piezas.find((pieza) => pieza.id === id)?.ocupa;
  const [objeto = 0, id, mover, dibujo, volumen] = fila(sitios, 'objeto');
  expect(de('objeto')?.hasta).toBe(objeto - 1);
  expect(['id', 'movimiento', 'dibujo', 'volumen'].map((pieza) => de(`objeto/${pieza}`)?.desde)).toEqual([
    id,
    mover,
    dibujo,
    volumen,
  ]);
  const [entera = 0, clase, union] = fila(sitios, 'fila');
  expect([de('fila')?.hasta, de('fila/clase')?.desde, de('fila/union')?.desde]).toEqual([
    entera - 1,
    clase,
    union,
  ]);
  const [variante = 0, humo, mide, mayor] = fila(sitios, 'variant');
  expect(de('variant')?.hasta).toBe(variante - 1);
  expect([de('variant/humo')?.desde, de('variant/sobra')?.desde, de('variant/indice')?.desde]).toEqual([
    humo,
    mide,
    mayor,
  ]);
});
