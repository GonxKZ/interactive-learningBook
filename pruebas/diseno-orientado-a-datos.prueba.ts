/** Los números de «Pensar en los datos», sacados de lo que imprimen sus programas. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import vuelta from '../contenido/disecciones/dis-bucle-con-lecturas-fantasma.ts';
import servilleta from '../contenido/ecuaciones/ec-calculo-de-servilleta.ts';
import chispa from '../contenido/laminas/lam-linea-de-cache-desperdiciada/lamina.ts';

const leer = (ruta: string): Promise<string> => readFile(`ejemplos/diseno-orientado-a-datos/${ruta}`, 'utf8');

const salida = async (ejemplo: string): Promise<string> =>
  (await leer(`${ejemplo}/resultados.json`)).replaceAll('\\n', '\n').replaceAll('"salida": "', '\n');

const capitulo = (): Promise<string> => readFile('contenido/v7/diseno-orientado-a-datos.mdx', 'utf8');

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

/** Como se escribe en el libro: coma decimal, y grupos de tres a partir de cinco cifras. */
const escrito = (n: number, decimales = 0): string => {
  const [entero = '', resto] = n.toFixed(decimales).split('.');
  const grupos = entero.length > 4 ? entero.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202f') : entero;
  return resto === undefined ? grupos : `${grupos},${resto}`;
};

it('los tiempos que se citan son los que midió el reloj', async () => {
  const reloj = await salida('reloj');
  const texto = await capitulo();
  const [enOrden = 0] = fila(reloj, 'recién creados, en orden');
  const [barajados = 0] = fila(reloj, 'tras un rato de batalla');
  const [seguidos = 0] = fila(reloj, 'objetos seguidos');
  expect(barajados).toBeGreaterThan(16.7);
  expect(texto).toContain(`el portátil ha tardado ${escrito(barajados, 1)}`);
  expect(texto).toContain(`han tardado ${escrito(seguidos, 1)}`);
  expect(texto).toContain(`tarda ${escrito(enOrden, 1)} ms`);
  expect(barajados / enOrden).toBeGreaterThan(4.5);
  expect(barajados / enOrden).toBeLessThan(5);
  expect(barajados / seguidos).toBeGreaterThan(5.5);
  expect(barajados / seguidos).toBeLessThan(6);
});

it('la servilleta usa las líneas que ha contado callgrind', async () => {
  const chispas = await salida('chispas');
  const texto = await capitulo();
  const { n = 0, l = 0, f = 0, k = 0 } = servilleta.ejemplo.valores;
  const [, objetos = 0] = [n, ...fila(chispas, 'objetos  ')];
  const [seguidas = 0] = fila(chispas, 'seguidas  ');
  const [justas = 0] = fila(chispas, 'justas  ');
  expect((objetos / n).toFixed(2)).toBe(String(l));
  expect((seguidas / n).toFixed(2)).toBe('1.75');
  expect((justas / n).toFixed(2)).toBe('0.31');
  expect(texto).toContain(`piden ${escrito(objetos)} líneas`);
  const ciclos = servilleta.calcular({ n, l, f, k });
  expect(ciclos).toBe(184_400_000);
  // A 3 GHz, en milisegundos.
  expect(Math.round(ciclos / 3e6)).toBe(61);
  expect(Math.round(servilleta.calcular({ n, l: 1.75, f, k }) / 3e6)).toBe(51);
  // La otra cuenta: 112 bytes de ida y 112 de vuelta a 33,73 GB por segundo.
  expect(((n * 224) / 33.73e6).toFixed(1)).toBe('2.7');
});

it('los campos de la lámina caen donde los pone el compilador', async () => {
  const campos = await salida('chispas');
  const sitios = [
    ['tabla virtual', 'objeto/tabla'],
    ['nombre', 'objeto/nombre'],
    ['activa  ', 'objeto/activa'],
    ['x, y', 'objeto/posicion'],
    ['textura', 'objeto/textura'],
    ['color', 'objeto/color'],
    ['vx, vy', 'objeto/velocidad'],
    ['al chocar', 'objeto/choque'],
    ['edad', 'objeto/edad'],
    ['dura', 'objeto/dura'],
  ] as const;
  for (const [campo, pieza] of sitios) {
    const [byte] = fila(campos, campo);
    expect(chispa.piezas.find(({ id }) => id === pieza)?.ocupa?.desde).toBe(byte);
  }
  const usa = ['tabla virtual', 'activa  ', 'x, y', 'vx, vy', 'edad'].map(
    (campo) => fila(campos, campo)[1] ?? NaN,
  );
  expect(usa).toEqual([8, 1, 8, 8, 4]);
  expect(await capitulo()).toContain(`${usa.reduce((suma, uno) => suma + uno, 0)} de 112`);
  expect(fila(campos, 'en total')).toEqual([112]);
});

it('las veces que se dicen en el texto salen de dividir', async () => {
  const [objetos = 0, conObjetos = 0] = fila(
    (await salida('mapa')).split('líneas  instr')[1] ?? '',
    'objetos',
  );
  const [bytes = 0, conBytes = 0] = fila((await salida('mapa')).split('líneas  instr')[1] ?? '', 'bytes');
  expect(Math.round(objetos / bytes)).toBe(81);
  expect((conObjetos / conBytes).toFixed(1)).toBe('2.0');

  const juntar = (await salida('tablas')).split(/\d+ arden y \d+ tienen escudo/u);
  const [, buscandoPocas = 0] = fila(juntar[1] ?? '', 'buscando');
  expect(Math.round(buscandoPocas / 359)).toBe(13);
  const [, buscando = 0] = fila(juntar[2] ?? '', 'buscando');
  const [, aLaVez = 0] = fila(juntar[2] ?? '', 'a la vez');
  expect(Math.round(buscando / aLaVez)).toBe(7);

  const buscar = await salida('buscar');
  const [todas = 0] = fila(buscar, 'ordenarlas todas');
  const [ocho = 0] = fila(buscar, 'solo las ocho, en orden');
  expect(Math.round(todas / ocho)).toBe(16);
});

it('cuándo compensa tener una tabla por estado, en líneas y en tiempo', async () => {
  const enLineas = [...(await salida('estados')).matchAll(/^ +(\d+) % +(\d+) +(\d+) +(\d+)$/gmu)].map(
    ([, ...cuatro]) => cuatro.map(Number),
  );
  const enTiempo = [
    ...(await salida('reloj-de-estados')).matchAll(/^ +(\d+) % +([\d.]+) ms +([\d.]+) ms +([\d.]+) ms$/gmu),
  ].map(([, ...cuatro]) => cuatro.map(Number));
  for (const filas of [enLineas, enTiempo])
    expect(filas.map(([parte]) => parte)).toEqual([0, 1, 5, 10, 20, 40]);
  const [[, dentro = 0, quietas = 0, aparte = 0] = [], muchas = []] = [enLineas[0], enLineas[5]];
  for (const [, conEnum = 0, conTablas = 0] of enLineas) expect(conTablas).toBeLessThan(conEnum);
  const porMudanza = ((muchas[2] ?? 0) - quietas) / 40_000;
  const texto = await capitulo();
  expect(texto).toContain(`Cada mudanza cuesta ${escrito(porMudanza, 1)} líneas`);
  const porCambio = ((muchas[1] ?? 0) - dentro) / 40_000;
  expect(texto).toContain(
    `y cuesta ${escrito(porCambio, 1)} líneas. Con una diferencia de ${escrito(porMudanza - porCambio, 1)}`,
  );
  expect(Math.round((dentro - quietas) / (porMudanza - porCambio) / 1000)).toBe(90);
  expect((dentro / aparte).toFixed(1)).toBe('3.8');

  const [[, enNave = 0, enTablas = 0, enColumna = 0] = [], , cinco = [], , , cuarenta = []] = enTiempo;
  const nsPorMudanza = (((cuarenta[2] ?? 0) - enTablas) / 40_000) * 1e6;
  expect(texto).toContain(`salen a ${escrito((enNave / dentro) * 1e6, 1)} ns cada una`);
  expect(texto).toContain(`tarda ${Math.floor(nsPorMudanza)} ns`);
  expect(texto).toContain(`Suman ${escrito(enNave - enTablas, 2)} ms`);
  const nsPorCambio = (((cuarenta[1] ?? 0) - enNave) / 40_000) * 1e6;
  expect(texto).toContain(`Cambiar el \`enum\` son ${Math.round(nsPorCambio)}`);
  expect(Math.floor(nsPorMudanza - nsPorCambio)).toBe(90);
  expect(Math.round(((enNave - enTablas) * 1e6) / (nsPorMudanza - nsPorCambio) / 100)).toBe(46);
  expect(enNave / enTablas).toBeGreaterThan(5);
  expect(enColumna).toBeGreaterThan(enNave);
  expect(Math.abs((cinco[1] ?? 0) - (cinco[2] ?? 0))).toBeLessThan(0.1);
  expect((cuarenta[2] ?? 0) / (cuarenta[1] ?? 1)).toBeGreaterThan(4);
});

it('lo que se disecciona es el bucle que genera el compilador', async () => {
  const [, miembros = ''] = (await salida('bucles')).split('mide_miembros\n');
  const generado = (miembros.split('mide_copias')[0] ?? '')
    .split('\n')
    .map((linea) => linea.replace('<--', '').trim().replaceAll(/ +/gu, ' '))
    .filter((linea) => linea !== '');
  const mostrado = vuelta.texto
    .trim()
    .split('\n')
    .map((linea) => linea.replaceAll(/ +/gu, ' '));
  expect(mostrado).toEqual(generado);
  expect(miembros.split('mide_copias')[0]?.match(/<--/gu)).toHaveLength(6);
});

it('el restrict en los punteros no quita ninguna lectura, y los otros tres sí', async () => {
  const [, optimizado = ''] = (await salida('bucles')).split('\n-O3\n');
  const lecturas = (como: string): number => fila(optimizado, como)[0] ?? NaN;
  expect(lecturas('restrict en los punteros')).toBe(lecturas('miembros'));
  expect(lecturas('restrict en this')).toBe(lecturas('copias'));
  expect(lecturas('bool en vez de uint8_t')).toBe(lecturas('copias'));
  expect(fila(await salida('en-rust'), 'de una en una')[0]).toBe(2);
});
