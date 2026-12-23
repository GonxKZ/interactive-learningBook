/** Las copias que usan los programas del capítulo, y los números que el texto, las láminas y las fórmulas sacan de ellos. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import ficha from '../contenido/disecciones/dis-una-ficha-por-copia.ts';
import cuando from '../contenido/ecuaciones/ec-cuando-preguntar.ts';
import error from '../contenido/ecuaciones/ec-pixeles-de-un-error.ts';
import espera from '../contenido/ecuaciones/ec-tiempo-de-traer-lo-que-falta.ts';
import capas from '../contenido/laminas/lam-capas-de-descarte/lamina.ts';
import glb from '../contenido/laminas/lam-formato-glb/lamina.ts';
import consulta from '../contenido/secuencias/sec-esperar-una-consulta.ts';

const leer = (ruta: string): Promise<string> => readFile(`ejemplos/dibujar-menos/${ruta}`, 'utf8');

const salida = async (ejemplo: string): Promise<string> =>
  (await leer(`${ejemplo}/resultados.json`)).replaceAll('\\n', '\n');

const numero = (texto: string): number => Number(texto.replace(',', '.').replaceAll(/[\s\u202f]/gu, ''));

it.each(['gl.hpp', 'entorno.sh'])('la ciudad y el bosque usan el mismo %s', async (archivo) => {
  expect(await leer(`ciudad/${archivo}`)).toBe(await leer(`llamadas/${archivo}`));
});

it('de una en una y por instancias sale la misma imagen', async () => {
  const huellas = [...(await salida('llamadas')).matchAll(/imagen ([0-9a-f]{16})/gu)].map(([, h]) => h);
  expect(huellas).toHaveLength(2);
  expect(new Set(huellas).size).toBe(1);
});

it('los índices y las copias de la disección son los del programa', async () => {
  expect(ficha.texto).toContain('GL_TRIANGLES, 384,');
  // 16 lados por 4 pisos, a seis índices por cuadro.
  expect(await leer('llamadas/manifiesto.json')).toContain('./arboles juntos 100 16 4');
  expect(16 * 4 * 6).toBe(384);
  expect(await salida('llamadas')).toContain('10000 llamadas, 1280000 triángulos');
});

it('las cifras de la lámina de las capas son las que cuenta el programa', async () => {
  const texto = await salida('ciudad');
  const contados = new Set([...texto.matchAll(/\d+/gu)].map(([n]) => n));
  const dichas = capas.piezas.flatMap((pieza) => pieza.cifras ?? []).map(({ valor }) => valor);
  expect(dichas).toHaveLength(11);
  for (const valor of dichas) expect(contados).toContain(String(numero(valor.replace(/[^\d\u202f]/gu, ''))));
});

it('una consulta nunca quita algo que se vea, si se espera o se comprueba', async () => {
  const filas = [
    ...(await salida('ciudad')).matchAll(/^(por ramas|de uno en uno|ramas y lo de ayer) .* (\d+)$/gmu),
  ];
  expect(filas).toHaveLength(5);
  for (const [, , mal] of filas) expect(mal).toBe('0');
});

it('la secuencia y la fórmula usan los precios del modelo', async () => {
  const precios = await leer('ciudad/precios.hpp');
  const precio = (nombre: string): number =>
    Number(new RegExp(`double ${nombre} = ([\\d.]+)`, 'u').exec(precios)?.[1]);
  expect(cuando.ejemplo.valores).toMatchObject({ q: precio('pregunta'), d: precio('llamada'), n: 4 });
  const pregunta = consulta.intercambios.find(({ id }) => id === 'respuesta');
  expect(pregunta?.llega).toBe((pregunta?.sale ?? 0) + precio('vuelta'));
  const dibujo = consulta.actividades.find(({ id }) => id === 'dibujando');
  expect((dibujo?.hasta ?? 0) - (dibujo?.desde ?? 0)).toBeCloseTo(700 * precio('triangulo'), 9);
});

it('el error de la fórmula es el de la versión de 160 triángulos vista a cien metros', async () => {
  const { e = 0, a = 0, v = 0 } = error.ejemplo.valores;
  expect(await salida('malla')).toContain(`160       ${(e * 100).toFixed(2).replace('.', ',')} cm`);
  expect(v).toBeCloseTo(200 * Math.tan((25 * Math.PI) / 180), 1);
  expect(await salida('detalle')).toContain(
    `se apartan ${((e * a) / v).toFixed(1).replace('.', ',')} píxeles`,
  );
});

it('los errores que usa la tabla de detalle son los que mide el programa de la roca', async () => {
  const medidos = [...(await salida('malla')).matchAll(/^ +(\d+) +([\d,]+) cm/gmu)].map(
    ([, n = '', cm = '']) => [Number(n), numero(cm)],
  );
  const usados = [...(await leer('detalle/detalle.py')).matchAll(/\((\d+), (0\.\d+)\)/gu)].map(
    ([, n = '', metros = '']) => [Number(n), Math.round(Number(metros) * 10_000) / 100],
  );
  expect(usados).toEqual(medidos);
});

it('la espera de la fórmula es la del coche con 100 MB', async () => {
  const { z = 0, m = 0, d = 0 } = espera.ejemplo.valores;
  expect(await salida('carga')).toMatch(
    new RegExp(`100 MB .* ${((z * m) / d).toFixed(1).replace('.', ',')} s`, 'u'),
  );
});

it('la lámina del archivo dice los bytes que hay en él', async () => {
  const texto = await salida('glb');
  const cifra = (pieza: string, nombre: string): string =>
    glb.piezas.find(({ id }) => id === pieza)?.cifras?.find((c) => c.nombre === nombre)?.valor ?? '';
  expect(texto).toContain('casa.glb, 696 bytes');
  expect(texto).toContain(`datos del ${cifra('json', 'El texto').replace('bytes ', '').replace('a', 'al')}`);
  expect(texto).toContain(`datos del ${cifra('bin', 'Los datos').replace('bytes ', '').replace('a', 'al')}`);
  expect(texto).toContain(`está en el ${cifra('bin/arriba', 'En el archivo')} del archivo: 00 00 80 3e`);
});
