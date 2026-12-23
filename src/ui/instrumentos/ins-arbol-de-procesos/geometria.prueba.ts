import { describe, expect, it } from 'vitest';
import { mesaDelArbol } from '#dominio/instrumentos/ins-arbol-de-procesos/instrumento.ts';
import { avanzar, iniciar, puedenAvanzar } from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import {
  ALTO_DE_HOJA,
  alturasDe,
  anchoDeHoja,
  bocasDe,
  centroDe,
  centroDeArchivo,
  centroDeProceso,
  hilosDe,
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
    expect(papelPara(con('ls'))).toEqual({ ordenes: ['ls'], numeros: 3, archivos: 0 });
    expect(papelPara(con('ls > lista.txt', [{ nombre: 'a', lineas: [] }]))).toEqual({
      ordenes: ['ls'],
      numeros: 4,
      archivos: 2,
    });
    expect(papelPara(con('ls | wc -l'))).toEqual({ ordenes: ['ls', 'wc -l'], numeros: 5, archivos: 0 });
    expect(papelPara(con('yes | head -2')).numeros).toBe(5);
  });

  it('una línea que no se entiende deja sitio para bash y nada más', () => {
    expect(papelPara(con('ls |'))).toEqual({ ordenes: [], numeros: 3, archivos: 0 });
  });

  it('en ninguna escena hace falta más sitio del que se ha guardado', () => {
    for (const { configuracion } of mesaDelArbol.escenarios) {
      const papel = papelPara(configuracion);
      for (const { procesos, archivos } of historia(configuracion)) {
        expect(archivos.length).toBeLessThanOrEqual(papel.archivos);
        for (const { descriptores } of procesos)
          for (const { numero } of descriptores) expect(numero).toBeLessThan(papel.numeros);
      }
    }
  });
});

describe('dónde va cada cosa', () => {
  const papel = { ordenes: ['ls', 'wc'], numeros: 5, archivos: 2 };

  it('bash en medio, y sus hijos repartidos', () => {
    expect([100, 101, 102].map((pid) => centroDeProceso(papel, pid))).toEqual([50, 25, 75]);
    expect(anchoDeHoja(papel)).toBe(47);
    expect(anchoDeHoja({ ...papel, ordenes: ['ls'] })).toBe(62);
    expect(centroDe({ ...papel, ordenes: [] }, 0)).toBe(50);
    expect([0, 4].map((numero) => sitioDeNumero(papel, numero))).toEqual([10, 90]);
    expect([0, 1].map((lugar) => centroDeArchivo(papel, lugar))).toEqual([25, 75]);
  });

  it('una tubería va de debajo de quien escribe a debajo de quien lee', () => {
    expect(bocasDe(papel, 0)).toEqual({ escritura: 31.5, lectura: 68.5 });
    const tres = { ...papel, ordenes: ['a', 'b', 'c'] };
    expect(bocasDe(tres, 0).lectura).toBeLessThan(bocasDe(tres, 1).escritura);
  });

  it('solo se guarda sitio para las tuberías y los archivos si va a haberlos', () => {
    const { bash, hijos, tubos, archivos, entero } = alturasDe(papel);
    expect([bash, hijos, tubos, archivos, entero]).toEqual([3.25, 8.25, 13.5, 16.25, 19.75]);
    expect(alturasDe({ ...papel, archivos: 0 }).entero).toBe(15.25);
    expect(alturasDe({ ...papel, ordenes: ['ls'] }).archivos).toBe(hijos + ALTO_DE_HOJA + 1);
  });

  it('dos veces abierto, dos lengüetas en el mismo archivo', () => {
    expect(sitioDeAbierto(papel, 0, 0, 1)).toBe(25);
    expect([0, 1].map((cual) => sitioDeAbierto(papel, 1, cual, 2))).toEqual([63.75, 86.25]);
  });

  it('la rama sale de la hoja de bash y llega a la del hijo', () => {
    expect(ramaDe({ ...papel, ordenes: ['ls'] }, 0)).toBe('M50 7.38C50 7.81 50 7.81 50 8.25');
    expect(ramaDe(papel, 0)).toMatch(/^M30\.5 7\.38C.* 30\.5 8\.25$/u);
    expect(ramaDe(papel, 1)).toMatch(/^M69\.5 7\.38C.* 69\.5 8\.25$/u);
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
      for (const { camino, clase, pid } of hilos) {
        const numeros = camino.match(/-?\d+(?:\.\d+)?/gu)?.map(Number) ?? [];
        expect(numeros.at(-1)).toBe(clase === 'archivo' ? alto.archivos : alto.tubos);
        expect(numeros[1]).toBeCloseTo((pid === 100 ? alto.bash : alto.hijos) + ALTO_DE_HOJA, 1);
      }
    }
  });

  it('los de bash bajan por el pasillo que hay entre los dos hijos', () => {
    const conTuberia = estados[1];
    if (conTuberia === undefined) throw new Error('Falta el paso del pipe');
    const [lectura, escritura] = hilosDe(conTuberia, papel);
    expect([lectura?.numero, escritura?.numero]).toEqual([3, 4]);
    expect(lectura?.camino).toContain(' 50.8 8.25V');
    expect(escritura?.camino).toContain(' 49.2 8.25V');
  });
});
