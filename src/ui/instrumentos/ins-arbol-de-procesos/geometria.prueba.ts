import { describe, expect, it } from 'vitest';
import { mesaDelArbol } from '#dominio/instrumentos/ins-arbol-de-procesos/instrumento.ts';
import { avanzar, iniciar, puedenAvanzar } from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import {
  altoDeHoja,
  alturasDe,
  anchoDeHoja,
  bocasDe,
  centroDe,
  centroDeArchivo,
  centroDeProceso,
  filaDeNumero,
  hilosDe,
  loUltimo,
  papelPara,
  ramaDe,
  sitioDeAbierto,
  sitioDeNumero,
} from './geometria.ts';

const con = (orden: string, archivos: Configuracion['archivos'] = []): Configuracion => ({
  orden,
  archivos,
  olvidaCerrar: false,
  capacidad: 4,
});
/** Los estados por los que pasa si siempre avanza el primero que puede. */
function historia(configuracion: Configuracion, pasos = 60): readonly Estado[] {
  const estados = [iniciar(configuracion)];
  for (let paso = 0; paso < pasos; paso += 1) {
    const ultimo = estados.at(-1);
    const [pid] = ultimo === undefined ? [] : puedenAvanzar(ultimo);
    if (ultimo === undefined || pid === undefined) break;
    estados.push(avanzar(ultimo, pid).estado);
  }
  return estados;
}

describe('el papel que hace falta', () => {
  it('una hoja por orden, y tantos huecos como descriptores llegue a haber', () => {
    expect(papelPara(con('ls'))).toEqual({
      ordenes: ['ls'],
      numeros: 3,
      archivos: 0,
      abiertos: false,
      salida: 0,
    });
    expect(papelPara(con('ls > lista.txt', [{ nombre: 'a', lineas: [] }]))).toEqual({
      ordenes: ['ls'],
      numeros: 4,
      archivos: 2,
      abiertos: true,
      salida: 0,
    });
    expect(papelPara(con('ls | wc -l', [{ nombre: 'a', lineas: [] }]))).toEqual({
      ordenes: ['ls', 'wc -l'],
      numeros: 5,
      archivos: 1,
      abiertos: false,
      salida: 1,
    });
    expect(papelPara(con('yes | head -2')).numeros).toBe(5);
  });

  it('una línea que no se entiende deja sitio para bash y nada más', () => {
    expect(papelPara(con('ls |'))).toEqual({
      ordenes: [],
      numeros: 3,
      archivos: 0,
      abiertos: false,
      salida: 0,
    });
  });

  it('en la terminal caben dos líneas, y de las demás se ve que las hay', () => {
    expect([[], ['a'], ['a', 'b'], ['a', 'b', 'c']].map(loUltimo)).toEqual([
      [],
      ['a'],
      ['a', 'b'],
      ['…', 'c'],
    ]);
    const nombres = ['carta.txt', 'notas.txt'].map((nombre) => ({ nombre, lineas: [] }));
    expect(papelPara(con('ls', nombres)).salida).toBe('carta.txt  notas.txt'.length);
  });

  it('en ninguna escena hace falta más sitio del que se ha guardado', () => {
    for (const { configuracion } of mesaDelArbol.escenarios) {
      const papel = papelPara(configuracion);
      for (const { procesos, archivos, abiertos } of historia(configuracion)) {
        expect(archivos.length).toBeLessThanOrEqual(papel.archivos);
        if (!papel.abiertos) expect(abiertos.map(({ clase }) => clase)).not.toContain('archivo');
        for (const { descriptores } of procesos)
          for (const { numero } of descriptores) expect(numero).toBeLessThan(papel.numeros);
      }
    }
  });
});

describe('dónde va cada cosa', () => {
  const papel = { ordenes: ['ls', 'wc'], numeros: 5, archivos: 2, abiertos: true, salida: 1 };
  const NUMEROS = [0, 1, 2, 3, 4];

  it('bash en medio, y sus hijos repartidos', () => {
    expect([100, 101, 102].map((pid) => centroDeProceso(papel, pid))).toEqual([50, 25, 75]);
    expect([100, 101].map((pid) => anchoDeHoja(papel, pid))).toEqual([62, 47]);
    expect(anchoDeHoja({ ...papel, ordenes: ['ls'] }, 101)).toBe(62);
    expect(centroDe({ ...papel, ordenes: [] }, 0)).toBe(50);
    expect([0, 1].map((lugar) => centroDeArchivo(papel, lugar))).toEqual([25, 75]);
  });

  it('los descriptores de bash van en fila, y los de sus hijos también si solo hay uno', () => {
    const uno = { ...papel, ordenes: ['ls'] };
    for (const [cual, pid] of [
      [papel, 100],
      [uno, 100],
      [uno, 101],
    ] as const) {
      expect(NUMEROS.map((numero) => sitioDeNumero(cual, pid, numero))).toEqual([10, 30, 50, 70, 90]);
      expect(NUMEROS.map((numero) => filaDeNumero(cual, pid, numero))).toEqual([0, 0, 0, 0, 0]);
    }
  });

  it('con dos hijos van al tresbolillo, y los de arriba caen entre los de abajo', () => {
    const sitios = NUMEROS.map((numero) => ({
      x: sitioDeNumero(papel, 101, numero),
      fila: filaDeNumero(papel, 101, numero),
    }));
    expect(sitios.map(({ fila }) => fila)).toEqual([0, 1, 0, 1, 0]);
    const entre = (100 * 2) / (papel.numeros + 1);
    for (const una of sitios)
      for (const otra of sitios)
        if (una !== otra)
          expect(Math.abs(una.x - otra.x)).toBeGreaterThanOrEqual(
            (una.fila === otra.fila ? entre : entre / 2) - 1e-9,
          );
  });

  it('una tubería va de debajo de quien escribe a debajo de quien lee', () => {
    expect(bocasDe(papel, 0)).toEqual({ escritura: 31.5, lectura: 68.5 });
    const tres = { ...papel, ordenes: ['a', 'b', 'c'] };
    expect(bocasDe(tres, 0).lectura).toBeLessThan(bocasDe(tres, 1).escritura);
  });

  it('solo se guarda sitio para las tuberías y los archivos si va a haberlos', () => {
    const { bash, hijos, tubos, lenguetas, archivos, entero } = alturasDe(papel);
    expect([bash, hijos, tubos, lenguetas, archivos, entero]).toEqual([
      2, 8.125, 15.9375, 18.8125, 20.3125, 22.125,
    ]);
    expect(alturasDe({ ...papel, archivos: 0 }).entero).toBe(17.8125);
    const uno = { ...papel, ordenes: ['ls'] };
    expect(alturasDe(uno).lenguetas).toBe(hijos + altoDeHoja(uno, 101) + 1);
  });

  it('sin nadie que abra un archivo no se guarda sitio para su lengüeta, y cabe en un teléfono', () => {
    const { archivos, entero } = alturasDe({ ...papel, abiertos: false });
    expect(archivos).toBeCloseTo(18.1875);
    expect(entero).toBe(20);
  });

  it('dos veces abierto, dos lengüetas en el mismo archivo', () => {
    expect(sitioDeAbierto(papel, 0, 0, 1)).toBe(25);
    expect([0, 1].map((cual) => sitioDeAbierto(papel, 1, cual, 2))).toEqual([63.75, 86.25]);
  });

  it('la rama sale de la hoja de bash y llega a la del hijo', () => {
    expect(ramaDe({ ...papel, ordenes: ['ls'] }, 0)).toBe('M50 7.38C50 7.75 50 7.75 50 8.13');
    expect(ramaDe(papel, 0)).toMatch(/^M31\.4 7\.38C.* 31\.4 8\.13$/u);
    expect(ramaDe(papel, 1)).toMatch(/^M68\.6 7\.38C.* 68\.6 8\.13$/u);
  });

  it('las ramas salen de entre dos descriptores de bash', () => {
    const { numeros } = papel;
    for (const orden of [0, 1]) {
      const x = Number(/^M([\d.]+)/u.exec(ramaDe(papel, orden))?.[1]);
      const dentro = ((x - 50) / anchoDeHoja(papel, 100)) * numeros + numeros / 2;
      expect(dentro).toBeCloseTo(Math.round(dentro), 5);
    }
  });
});

describe('los hilos', () => {
  const configuracion = con('ls | wc -l > cuenta.txt');
  const papel = papelPara(configuracion);
  const estados = historia(configuracion);

  it('uno por descriptor que no lleve a la terminal, y acaba en lo que tiene abierto', () => {
    const alto = alturasDe(papel);
    for (const estado of estados) {
      const hilos = hilosDe(estado, papel);
      const fuera = estado.procesos.flatMap(({ descriptores }) =>
        descriptores.filter(({ abierto }) => abierto !== 'terminal'),
      );
      expect(hilos.map(({ hacia }) => hacia)).toEqual(fuera.map(({ abierto }) => abierto));
      for (const { camino, clase, pid, numero } of hilos) {
        const numeros = camino.match(/-?\d+(?:\.\d+)?/gu)?.map(Number) ?? [];
        expect(numeros.at(-1)).toBeCloseTo(clase === 'archivo' ? alto.lenguetas : alto.tubos, 1);
        const pie = (pid === 100 ? alto.bash : alto.hijos) + altoDeHoja(papel, pid);
        // En los hijos, los pares van en la fila de arriba, que está 1,5 más alta.
        expect(numeros[1]).toBeCloseTo(pid === 100 || numero % 2 === 1 ? pie : pie - 1.5, 1);
      }
    }
  });

  it('los de bash bajan por el pasillo que hay entre los dos hijos', () => {
    const conTuberia = estados[1];
    if (conTuberia === undefined) throw new Error('Falta el paso del pipe');
    const [lectura, escritura] = hilosDe(conTuberia, papel);
    expect([lectura?.numero, escritura?.numero]).toEqual([3, 4]);
    expect(lectura?.camino).toContain(' 50.8 8.13V');
    expect(escritura?.camino).toContain(' 49.2 8.13V');
  });
});
