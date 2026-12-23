import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { abrirEvidencia, EvidenciaInservible } from './evidencia.ts';
import { medicionesSinGuardar, revisarMediciones } from './mediciones.ts';

/** Una copia de un ejemplo del libro que mide de verdad. */
const ID = 'cache/de-16-en-16';
let raiz = '';
beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'mediciones-'));
  await cp(join(process.cwd(), 'ejemplos', ID), join(raiz, 'ejemplos', ID), { recursive: true });
});
afterEach(() => rm(raiz, { recursive: true, force: true }));

const medicion = () => abrirEvidencia({ raiz, nombresDeLaMaquina: [] }).medicion(ID);
const cambiar = async (archivo: string, antes: string, despues: string): Promise<void> => {
  const ruta = join(raiz, 'ejemplos', ID, archivo);
  const texto = await readFile(ruta, 'utf8');
  expect(texto).toContain(antes);
  await writeFile(ruta, texto.replace(antes, despues));
};

it('una medición del libro se lee entera', async () => {
  const { unidad, series } = await medicion();
  expect(unidad).toBe('ms');
  expect(series.map(({ puntos }) => puntos.map(({ x, repeticiones }) => [x, repeticiones.length]))).toEqual([
    [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024].map((x) => [x, 11]),
  ]);
});

it('corregir la pregunta no obliga a medir otra vez', async () => {
  await cambiar('manifiesto.json', '¿Cuánto se ahorra', '¿Cuánto tiempo se ahorra');
  expect((await medicion()).pregunta).toContain('¿Cuánto tiempo se ahorra');
});

it('si cambia el programa, las medidas ya no valen, y se dice qué archivo ha sido', async () => {
  await cambiar('pasos.c', '#include', '// otra cosa\n#include');
  await expect(medicion()).rejects.toThrow(EvidenciaInservible);
  await expect(medicion()).rejects.toThrow('pasos.c');
  expect(await revisarMediciones(raiz)).toHaveLength(1);
});

it('unas medidas mal escritas dicen qué campo falla', async () => {
  await cambiar('medidas.json', '"fecha": "2026', '"fecha": "26');
  await expect(medicion()).rejects.toThrow('entorno.fecha');
});

it('unas medidas que faltan se avisan sin que la comprobación falle', async () => {
  await rm(join(raiz, 'ejemplos', ID, 'medidas.json'));
  expect(await revisarMediciones(raiz)).toEqual([]);
  expect(await medicionesSinGuardar(raiz)).toEqual([
    `ejemplos/${ID}: falta medidas.json, con las repeticiones que escribe el paso «medir»`,
  ]);
  await expect(medicion()).rejects.toThrow('falta medidas.json');
});
