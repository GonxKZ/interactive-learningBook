import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { generarPrograma } from './_pruebas/generador.ts';
import { correr, esDelMonton, type Intervalo, type Maquina } from './maquina.ts';
import { escribir } from './texto.ts';

const semillas = fc.integer({ min: 1, max: 2_000_000_000 });

const dentro = (paso: number, { desde, hasta }: Intervalo) =>
  paso >= desde && (hasta === null || paso <= hasta);

const contiene = (fuera: Intervalo, dentroDe: Intervalo) =>
  dentroDe.desde >= fuera.desde &&
  (fuera.hasta === null || (dentroDe.hasta !== null && dentroDe.hasta <= fuera.hasta));

const ejecutar = (semilla: number): Maquina => correr(generarPrograma(semilla));

describe('cualquier programa del lenguaje, ejecutado', () => {
  test.prop([semillas])('da siempre la misma ejecución', (semilla) => {
    expect(ejecutar(semilla)).toEqual(ejecutar(semilla));
  });

  test.prop([semillas])('tiene una columna por paso, cada una en una línea del texto', (semilla) => {
    const maquina = ejecutar(semilla);
    const lineas = escribir(maquina.programa).lineas.length;
    maquina.columnas.forEach((columna, indice) => {
      expect(columna.paso).toBe(indice);
      if (columna.linea !== null) expect(columna.linea).toBeGreaterThanOrEqual(1);
      if (columna.linea !== null) expect(columna.linea).toBeLessThanOrEqual(lineas);
    });
    expect(maquina.final?.clase === 'no-compila' ? null : maquina.final?.paso).toBe(
      maquina.columnas.length - 1,
    );
  });

  test.prop([semillas])('cada vida cabe en su sitio y cada valor cambia mientras hay sitio', (semilla) => {
    const maquina = ejecutar(semilla);
    for (const objeto of maquina.objetos) {
      if (objeto.vida !== null) expect(contiene(objeto.sitio, objeto.vida)).toBe(true);
      for (const cambio of objeto.valores) expect(dentro(cambio.paso, objeto.sitio)).toBe(true);
      if (maquina.programa.lenguaje === 'c' && objeto.duracion === 'automatica') {
        expect(objeto.vida).toEqual(objeto.sitio);
      }
    }
  });

  test.prop([semillas])('los punteros llevan a objetos que existen', (semilla) => {
    const maquina = ejecutar(semilla);
    const destinos = maquina.objetos.flatMap(({ valores }) =>
      valores.flatMap(({ valor }) => (valor?.clase === 'puntero' && valor.a !== null ? [valor.a] : [])),
    );
    for (const destino of destinos) expect(maquina.objetos[destino - 1]?.id).toBe(destino);
  });

  test.prop([semillas])('las llamadas se anidan unas dentro de otras', (semilla) => {
    const { llamadas } = ejecutar(semilla);
    for (const una of llamadas) {
      for (const otra of llamadas) {
        if (una.id === otra.id) continue;
        const separadas =
          (una.hasta !== null && una.hasta < otra.desde) || (otra.hasta !== null && otra.hasta < una.desde);
        const unaDentro = contiene(
          { desde: otra.desde, hasta: otra.hasta },
          { desde: una.desde, hasta: una.hasta },
        );
        const otraDentro = contiene(
          { desde: una.desde, hasta: una.hasta },
          { desde: otra.desde, hasta: otra.hasta },
        );
        expect(separadas || unaDentro || otraDentro).toBe(true);
      }
    }
  });

  test.prop([semillas])('lo que se fuga es memoria dinámica viva al final', (semilla) => {
    const maquina = ejecutar(semilla);
    if (maquina.final?.clase !== 'terminado') return;
    const { paso, fugas } = maquina.final;
    for (const id of fugas) {
      const objeto = maquina.objetos[id - 1];
      expect(objeto !== undefined && esDelMonton(objeto)).toBe(true);
      expect(objeto?.vida?.hasta).toBe(paso);
      expect(objeto?.inalcanzableDesde).not.toBeNull();
    }
  });
});
