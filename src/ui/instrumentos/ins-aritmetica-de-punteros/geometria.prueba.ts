import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { insAritmeticaDePunteros } from '#dominio/instrumentos/ins-aritmetica-de-punteros/instrumento.ts';
import { aplicar, empezar } from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-aritmetica-de-punteros/maquina.ts';
import { deOchoEnOcho, memoriaDe } from './geometria.ts';
import type { Memoria, Trozo } from './geometria.ts';
import { cuentasPosibles, losQueSeMueven, viajesDe } from './gestos.ts';

const { escenarios } = insAritmeticaDePunteros;
const deLaEscena = (id: string): Configuracion => {
  const suya = escenarios.find((una) => una.id === id);
  if (suya === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return suya.configuracion;
};

/** Los estados por los que pasa una lista de acciones, con el de partida. */
function recorrer(configuracion: Configuracion, acciones: readonly Accion[]): readonly Estado[] {
  const estados = [empezar(configuracion)];
  for (const accion of acciones)
    estados.push(aplicar(estados.at(-1) ?? empezar(configuracion), accion).estado);
  return estados;
}

const enCadaPaso = (estados: readonly Estado[]): readonly Memoria[] =>
  estados.map((estado, i) => memoriaDe(estado, estados[i - 1] ?? null));

const bytesDe = (trozos: readonly Trozo[]): readonly number[] =>
  trozos.flatMap(({ byte, bytes }) => Array.from({ length: bytes }, (_, i) => byte + i));

describe('la memoria dibujada', () => {
  it.each(escenarios.map(({ id, configuracion }) => [id, configuracion] as const))(
    'en «%s» cada byte es de un elemento o no es de nadie, y no falta ninguno',
    (_, configuracion) => {
      const { porFila, filas, filasDeOcho, arrays, ajenos } = memoriaDe(empezar(configuracion), null);
      const bytes = bytesDe([...arrays.flatMap(({ elementos }) => elementos), ...ajenos]);
      expect(bytes.toSorted((uno, otro) => uno - otro)).toEqual(
        Array.from({ length: filas * porFila }, (__, i) => i),
      );
      // La última parada de cada array tiene fila, también con ocho bytes por fila.
      for (const { final } of arrays) expect(final.byte).toBeLessThan(filasDeOcho * 8);
    },
  );

  it.each(escenarios.map(({ id, configuracion }) => [id, configuracion] as const))(
    'en «%s» un salto mide los elementos que avanza por lo que ocupa cada uno',
    (_, configuracion) => {
      const estados = recorrer(configuracion, configuracion.guion);
      for (const [i, { saltos }] of enCadaPaso(estados).entries()) {
        for (const { nombre, direccion } of estados[i]?.punteros ?? []) {
          const antes = estados[i - 1]?.punteros.find((uno) => uno.nombre === nombre)?.direccion ?? direccion;
          const suyos = saltos.filter(({ puntero }) => puntero === nombre);
          expect(bytesDe(suyos)).toHaveLength(Math.abs(direccion - antes));
          expect(suyos.filter(({ total }) => total !== null)).toHaveLength(direccion === antes ? 0 : 1);
        }
      }
    },
  );

  it('en la última parada la bandera está hueca, y al leer ahí se tropieza', () => {
    const [estado] = recorrer(deLaEscena('libre'), []);
    const p = (cuanto: number): Accion => ({ tipo: 'mover', puntero: 'p', cuanto });
    const estados = recorrer(deLaEscena('libre'), [p(5), { tipo: 'leer', puntero: 'p' }]);
    const [antes, alFinal, parado] = enCadaPaso(estados);
    expect(estado?.parada).toBeNull();
    expect(antes?.banderas[0]?.alFinal).toBe(false);
    expect(alFinal?.banderas[0]?.alFinal).toBe(true);
    expect(parado?.tropiezo).toEqual({ byte: alFinal?.banderas[0]?.byte, calculando: false });
  });

  it('pasarse al calcular se dibuja donde se quería llegar, sin salir del dibujo', () => {
    const [, parado] = enCadaPaso(
      recorrer(deLaEscena('libre'), [{ tipo: 'mover', puntero: 'p', cuanto: 6 }]),
    );
    expect(parado?.tropiezo).toEqual({ byte: 24, calculando: true });
    const [, atras] = enCadaPaso(
      recorrer(deLaEscena('libre'), [{ tipo: 'mover', puntero: 'p', cuanto: -1 }]),
    );
    expect(atras?.tropiezo).toEqual({ byte: 0, calculando: true });
  });

  it('si dos señalan el mismo byte, cada nombre se escribe por su lado', () => {
    for (const memoria of enCadaPaso(recorrer(deLaEscena('el-vecino'), deLaEscena('el-vecino').guion))) {
      const sitios = memoria.banderas.map(({ byte, lado }) => `${String(byte)} ${lado}`);
      expect(new Set(sitios).size).toBe(sitios.length);
    }
  });
});

describe('partir de ocho en ocho', () => {
  it('no pierde ni repite ningún byte, y ningún trozo cruza una fila', () => {
    fc.assert(
      fc.property(fc.nat(200), fc.nat(60), (byte, bytes) => {
        const trozos = deOchoEnOcho({ byte, bytes });
        expect(bytesDe(trozos)).toEqual(Array.from({ length: bytes }, (_, i) => byte + i));
        for (const uno of trozos)
          expect(Math.floor(uno.byte / 8)).toBe(Math.floor((uno.byte + uno.bytes - 1) / 8));
      }),
    );
  });
});

describe('los gestos', () => {
  it('`fin` solo se compara: no tiene mandos', () => {
    expect(losQueSeMueven(deLaEscena('hasta-el-final-y-uno-mas'))).toEqual(['p']);
    expect(losQueSeMueven(deLaEscena('libre'))).toEqual(['p', 'q']);
    expect(losQueSeMueven(deLaEscena('mismo-paso-distinto-tamano'))).toHaveLength(4);
  });

  it('con dos punteros se comparan y se restan; con el programa parado, nada', () => {
    const [estado, parado] = recorrer(deLaEscena('libre'), [{ tipo: 'mover', puntero: 'p', cuanto: 9 }]);
    if (estado === undefined || parado === undefined) throw new Error('No hay estados');
    expect(cuentasPosibles(estado).map(({ tipo }) => tipo)).toEqual(['comparar', 'comparar', 'restar']);
    expect(cuentasPosibles(parado)).toEqual([]);
    expect(cuentasPosibles(empezar(deLaEscena('mismo-paso-distinto-tamano')))).toHaveLength(2);
  });

  it('la cuenta que se acaba de hacer no se ofrece otra vez', () => {
    const [, comparado] = recorrer(deLaEscena('libre'), [
      { tipo: 'comparar', izquierdo: 'p', operador: '==', derecho: 'q' },
    ]);
    if (comparado === undefined) throw new Error('No hay estado');
    expect(cuentasPosibles(comparado).map(({ tipo }) => tipo)).toEqual(['comparar', 'restar']);
  });

  it('al leer viaja el valor, y al comparar, las dos direcciones', () => {
    const estado = empezar(deLaEscena('libre'));
    const lee = aplicar(estado, { tipo: 'leer', puntero: 'p' });
    expect(viajesDe({ sucesos: lee.sucesos, estado: lee.estado }).map(({ que }) => que)).toEqual(['1']);
    const compara = aplicar(estado, { tipo: 'comparar', izquierdo: 'p', operador: '==', derecho: 'q' });
    expect(viajesDe({ sucesos: compara.sucesos, estado: compara.estado })).toHaveLength(2);
    const mueve = aplicar(estado, { tipo: 'mover', puntero: 'p', cuanto: 1 });
    expect(viajesDe({ sucesos: mueve.sucesos, estado: mueve.estado })).toEqual([]);
  });
});
