/** Los números de «ECS por dentro», sacados de lo que imprimen sus programas y del motor del laboratorio. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import lamina from '../contenido/laminas/lam-arquetipos-y-dispersos/lamina.ts';
import { COMPONENTES, medidas } from '#dominio/laboratorios/lab10/componentes/componentes.ts';
import type { Componente } from '#dominio/laboratorios/lab10/componentes/componentes.ts';
import { dispersosVacios, poner } from '#dominio/laboratorios/lab10/componentes/dispersos.ts';
import { escenas } from '#dominio/laboratorios/lab10/componentes/escenas.ts';
import { iniciar } from '#dominio/laboratorios/lab10/componentes/estado.ts';
import { motor } from '#dominio/laboratorios/lab10/componentes/motor.ts';
import { mudar, sinTablas } from '#dominio/laboratorios/lab10/componentes/tablas.ts';

const salida = async (ejemplo: string): Promise<string> =>
  (await readFile(`ejemplos/ecs/${ejemplo}/resultados.json`, 'utf8'))
    .replaceAll('\\n', '\n')
    .replaceAll('"salida": "', '\n');

const capitulo = (): Promise<string> => readFile('contenido/v7/ecs.mdx', 'utf8');

/** Los números de la primera fila que empieza así. */
const fila = (texto: string, nombre: string): readonly number[] => {
  const encontrada = texto.split('\n').find((linea) => linea.trim().startsWith(nombre)) ?? '';
  return [
    ...encontrada
      .trim()
      .slice(nombre.length)
      .matchAll(/\d+(?:\.\d+)?/gu),
  ].map(([n]) => Number(n));
};

/** Las seis cosas de la sala. Se crean como en el programa, componente a componente. */
const LLEVAN: readonly (readonly Componente[])[] = [
  ['posicion', 'dibujo'],
  ['posicion', 'vida', 'velocidad', 'dibujo'],
  ['posicion', 'vida', 'dibujo'],
  ['posicion', 'vida', 'velocidad', 'dibujo'],
  ['posicion', 'vida', 'dibujo'],
  ['posicion', 'velocidad', 'dibujo'],
];
const BARRIL = 2;
const MEDIDAS = medidas(16);

it('la patada mueve lo mismo en el programa y en el laboratorio', async () => {
  let tablas = sinTablas([]);
  let almacenes = dispersosVacios(null);
  LLEVAN.forEach((lleva, indice) => {
    lleva.forEach((componente, cuantos) => {
      const suyos = Object.fromEntries(lleva.slice(0, cuantos + 1).map((uno) => [uno, 1]));
      ({ tablas } = mudar(tablas, indice, suyos, MEDIDAS));
      almacenes = poner(almacenes, { indice, componente, valor: 1 }, MEDIDAS).dispersos;
    });
  });
  const conVelocidad = { posicion: 1, vida: 1, dibujo: 1, velocidad: 3 };
  const mudanza = mudar(tablas, BARRIL, conVelocidad, MEDIDAS);
  const puesta = poner(almacenes, { indice: BARRIL, componente: 'velocidad', valor: 3 }, MEDIDAS);
  const mundo = await salida('mundo');
  expect(mundo).toContain(`después, con ${mudanza.movimiento.bytes} bytes copiados`);
  expect(mundo).toContain(`después, con ${puesta.movimiento.bytes} bytes copiados`);
  expect(mudanza.equipaje).toBe(28);
  expect(mundo).toContain(`Velocidad  ${puesta.dispersos.conjuntos.velocidad.densa.join(' ')}`);
  const llegada = mudanza.hacia === null ? undefined : mudanza.tablas.tablas[mudanza.hacia.tabla];
  expect(llegada?.filas.map(({ indice }) => indice)).toEqual([1, 3, BARRIL]);
});

it('la lámina dice los bytes de las dos copias', () => {
  const copiados = lamina.piezas
    .flatMap(({ cifras = [] }) => cifras)
    .filter(({ nombre }) => nombre.startsWith('Lo que se copia'))
    .map(({ valor }) => valor);
  expect(copiados).toEqual(['28 bytes', '28 bytes', '0 bytes']);
});

it('las veces que se dicen al recorrer salen de las líneas contadas', async () => {
  const mundo = await salida('mundo');
  const lineas = (manera: string) => fila(mundo, `${manera} `)[3] ?? NaN;
  const recorre = mundo.slice(mundo.indexOf('pasa por'));
  const [visitadas, movidas] = fila(recorre, 'indices');
  expect((movidas ?? NaN) / (visitadas ?? NaN)).toBeCloseTo(0.3, 1);
  const de = (manera: string) => fila(recorre, manera)[3] ?? NaN;
  expect(de('almacenes')).toBeGreaterThan(de('indices'));
  expect(Math.round(de('almacenes') / de('tablas'))).toBe(6);
  expect(de('grupo')).toBe(de('tablas'));
  expect(lineas('objetos')).toBe(de('objetos'));
});

it('las páginas ahorran lo que dice el texto', async () => {
  const paginas = await salida('paginas');
  const [entero = NaN, conPaginas] = fila(paginas, 'solo la última');
  const texto = await capitulo();
  expect(texto).toContain(`${Math.round(entero / 1024)} MiB se quedan en ${conPaginas ?? NaN} KiB`);
  const [igual = NaN, todas = NaN] = fila(paginas, 'una de cada mil');
  expect(todas).toBeGreaterThanOrEqual(igual);
});

it('con más entidades hacen falta más cambios para que ganen los almacenes', async () => {
  const reloj = await salida('reloj');
  const filas = ['10000 ', '100000 ', '1000000 '].map((cuantas) => fila(reloj, cuantas));
  const cruces = filas.map((una) => una[4] ?? NaN);
  expect(cruces).toEqual(cruces.toSorted((a, b) => a - b));
  for (const [
    recorreTablas = NaN,
    recorreAlmacenes = NaN,
    cambiaTablas = NaN,
    cambiaAlmacenes = NaN,
  ] of filas) {
    expect(recorreTablas).toBeLessThan(recorreAlmacenes);
    expect(cambiaAlmacenes).toBeLessThan(cambiaTablas);
  }
});

it('al empezar «Tus entidades», las tablas copian menos en tres cambios', async () => {
  const libre = escenas.find(({ id }) => id === 'libre');
  if (libre === undefined) throw new Error('No está la escena');
  const estado = iniciar(libre.configuracion);
  const ganan = estado.entidades.lista.flatMap(({ indice }) =>
    (['poner', 'quitar'] as const).flatMap((tipo) =>
      COMPONENTES.flatMap((componente) => {
        const { gasto } = motor.reducir(estado, { tipo, indice, componente }).estado;
        const tablas = gasto.tablas.bytes - estado.gasto.tablas.bytes;
        const almacenes = gasto.dispersos.bytes - estado.gasto.dispersos.bytes;
        return tablas < almacenes ? [`${tipo} ${componente} ${indice}: ${tablas} y ${almacenes}`] : [];
      }),
    ),
  );
  expect(ganan).toEqual([
    'quitar posicion 3: 24 y 40',
    'quitar velocidad 3: 24 y 32',
    'quitar dibujo 14: 8 y 16',
  ]);
  const texto = await capitulo();
  expect(texto).toContain('son 24 contra 40');
  expect(texto).toContain('las tablas copian 24 bytes');
});
