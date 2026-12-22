import { mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { abrirMemoria, claveDeTraza } from './memoria.ts';

const carpetas: string[] = [];
const carpetaNueva = (): string => {
  const carpeta = mkdtempSync(join(tmpdir(), 'memoria-'));
  carpetas.push(carpeta);
  return carpeta;
};
afterAll(() => {
  for (const carpeta of carpetas) rmSync(carpeta, { recursive: true, force: true });
});

const archivosDe = (carpeta: string): readonly string[] =>
  readdirSync(carpeta, { recursive: true, withFileTypes: true })
    .filter((entrada) => entrada.isFile())
    .map((entrada) => join(entrada.parentPath, entrada.name));

const envejecer = (archivo: string, dias: number): void => {
  const fecha = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
  utimesSync(archivo, fecha, fecha);
};

describe('lo comprobado', () => {
  it('solo vale lo anotado, y lo ve cualquiera que abra la misma carpeta', () => {
    const carpeta = carpetaNueva();
    const memoria = abrirMemoria(carpeta);
    expect(memoria.vale('abc123')).toBe(false);
    memoria.anotar('abc123');
    expect(memoria.vale('abc123')).toBe(true);
    expect(memoria.vale('abc124')).toBe(false);
    expect(abrirMemoria(carpeta).vale('abc123')).toBe(true);
  });

  it('las trazas de una prueba salen de la más reciente a la más antigua, y no se mezclan con otras', () => {
    const carpeta = carpetaNueva();
    const memoria = abrirMemoria(carpeta);
    const vieja = { configuracion: 'c', entradas: { 'a.ts': '1' } };
    const nueva = { configuracion: 'c', entradas: { 'a.ts': '2' } };
    memoria.anotarTraza('una.prueba.ts', vieja);
    for (const archivo of archivosDe(carpeta)) envejecer(archivo, 1);
    memoria.anotarTraza('una.prueba.ts', nueva);
    expect(memoria.trazas('una.prueba.ts')).toEqual([nueva, vieja]);
    expect(memoria.trazas('otra.prueba.ts')).toEqual([]);
  });

  it('de cada prueba guarda las veinticuatro últimas', () => {
    const memoria = abrirMemoria(carpetaNueva());
    for (let i = 0; i < 30; i += 1) {
      memoria.anotarTraza('una.prueba.ts', { configuracion: 'c', entradas: { 'a.ts': String(i) } });
    }
    expect(memoria.trazas('una.prueba.ts')).toHaveLength(24);
  });

  it('un archivo estropeado no cuenta', () => {
    const carpeta = carpetaNueva();
    const memoria = abrirMemoria(carpeta);
    memoria.anotarTraza('una.prueba.ts', { configuracion: 'c', entradas: {} });
    for (const archivo of archivosDe(carpeta)) writeFileSync(archivo, '{"configuracion":"c"');
    expect(memoria.trazas('una.prueba.ts')).toEqual([]);
    for (const archivo of archivosDe(carpeta)) writeFileSync(archivo, '{"entradas":{}}');
    expect(memoria.trazas('una.prueba.ts')).toEqual([]);
  });

  it('una vez al día borra lo que nadie usa desde hace diez', () => {
    const carpeta = carpetaNueva();
    const memoria = abrirMemoria(carpeta);
    memoria.anotar('vieja');
    memoria.anotar('usada');
    for (const archivo of archivosDe(carpeta)) envejecer(archivo, 11);
    expect(memoria.vale('usada')).toBe(true);
    memoria.podar();
    expect(memoria.vale('vieja')).toBe(false);
    expect(memoria.vale('usada')).toBe(true);

    memoria.anotar('otra');
    for (const archivo of archivosDe(carpeta).filter((ruta) => ruta.endsWith('otra'))) envejecer(archivo, 11);
    memoria.podar();
    expect(memoria.vale('otra')).toBe(true);
  });
});

it('la clave de una traza no depende del orden de sus entradas, y sí de todo lo demás', () => {
  const traza = { configuracion: 'c', entradas: { a: '1', b: '2' } };
  const clave = claveDeTraza('p', traza);
  expect(claveDeTraza('p', { configuracion: 'c', entradas: { b: '2', a: '1' } })).toBe(clave);
  expect(claveDeTraza('q', traza)).not.toBe(clave);
  expect(claveDeTraza('p', { ...traza, configuracion: 'd' })).not.toBe(clave);
  expect(claveDeTraza('p', { ...traza, entradas: { a: '1', b: '3' } })).not.toBe(clave);
  expect(claveDeTraza('p', { ...traza, entradas: { a: '1' } })).not.toBe(clave);
});
