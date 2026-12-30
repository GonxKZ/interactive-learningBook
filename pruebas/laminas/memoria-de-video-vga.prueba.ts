/** La tarjeta de los casos hace lo que cuenta Abrash, y el dibujo dice en cada paso lo que la tarjeta tiene. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { Estado, Plano, Tarjeta } from '#contenido/laminas/lam-memoria-de-video-vga/casos.ts';
import {
  bits,
  CASOS,
  CIELO,
  COMETA,
  CUATRO,
  EL_ROJO,
  enLaDireccion,
  escribir,
  leer,
  NUBE,
  recibe,
  REPOSO,
} from '#contenido/laminas/lam-memoria-de-video-vga/casos.ts';
import lamina from '#contenido/laminas/lam-memoria-de-video-vga/lamina.ts';
import { montaje } from '#contenido/laminas/lam-memoria-de-video-vga/montaje.ts';

const pasos = (caso: string): readonly Estado[] => {
  const suyos = CASOS[caso];
  if (suyos === undefined) throw new Error(`no hay ningún caso «${caso}»`);
  return suyos;
};
const paso = (caso: string, numero: number): Estado => {
  const suyo = pasos(caso)[numero - 1];
  if (suyo === undefined) throw new Error(`«${caso}» no tiene paso ${String(numero)}`);
  return suyo;
};
const loQueDice = (estado: Estado, cual: string): string => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return (solido.impresos ?? []).map(({ texto }) => texto).join(' ');
};
const cambian = (antes: readonly number[], ahora: readonly number[]): readonly number[] =>
  ahora.flatMap((color, x) => (color === antes[x] ? [] : [x]));

const unPlano = fc.constantFrom<Plano>(...CUATRO);
const unByte = fc.integer({ min: 0, max: 255 });
const unaTarjeta: fc.Arbitrary<Tarjeta> = fc.record({
  memoria: fc.array(unByte, { minLength: 16, maxLength: 16 }),
  mapMask: fc.tuple(fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean()),
  bitMask: unByte,
  readMap: unPlano,
  latches: fc.option(fc.tuple(unByte, unByte, unByte, unByte)),
});

describe('la tarjeta de los casos', () => {
  test.prop([unaTarjeta, unPlano])(
    'una lectura llena los cuatro latches, y al procesador le llega el del Read Map',
    (tarjeta, direccion) => {
      const leida = leer(tarjeta, direccion);
      expect(leida.latches).toEqual(tarjeta.memoria.slice(4 * direccion, 4 * direccion + 4));
      expect(recibe(leida)).toBe(tarjeta.memoria[4 * direccion + tarjeta.readMap]);
      expect(leida.memoria).toEqual(tarjeta.memoria);
    },
  );

  test.prop([unaTarjeta, unPlano, unByte])(
    'una escritura solo cambia la dirección pedida, y en ella solo los planos con un 1 en el Map Mask',
    (tarjeta, direccion, byte) => {
      const escrita = escribir(tarjeta, direccion, byte);
      for (const x of cambian(tarjeta.memoria, escrita.memoria)) {
        expect(Math.floor(x / 4)).toBe(direccion);
        expect(tarjeta.mapMask[x % 4]).toBe(true);
      }
    },
  );

  test.prop([unaTarjeta, unPlano, unByte])(
    'cada bit guardado sale del procesador si el Bit Mask tiene un 1, y si no, del latch de ese plano',
    (tarjeta, direccion, byte) => {
      const guardado = enLaDireccion(escribir(tarjeta, direccion, byte).memoria, direccion);
      for (const plano of CUATRO.filter((cual) => tarjeta.mapMask[cual]))
        for (let bit = 0; bit < 8; bit += 1) {
          const deQuien = (tarjeta.bitMask >> bit) & 1 ? byte : (tarjeta.latches?.[plano] ?? 0);
          expect((guardado[plano] >> bit) & 1).toBe((deQuien >> bit) & 1);
        }
    },
  );

  it('los bits se escriben como en un programa, con el del plano 3 a la izquierda', () => {
    expect(bits('0100')).toEqual([false, false, true, false]);
    expect(bits('0001')).toEqual([true, false, false, false]);
  });
});

describe('lo que dice el dibujo', () => {
  const todos = [REPOSO, ...Object.values(CASOS).flat()];

  it('en los planos están los números de la memoria, cada uno en el resto de su columna', () => {
    for (const estado of todos)
      estado.tarjeta.memoria.forEach((color, x) => {
        expect(loQueDice(estado, `byte-${String(x % 4)}-${String(Math.floor(x / 4))}`)).toBe(String(color));
      });
  });

  it('los registros enseñan lo que se les ha puesto', () => {
    for (const estado of todos) {
      const { mapMask, readMap, bitMask } = estado.tarjeta;
      expect(CUATRO.map((plano) => loQueDice(estado, `map-mask-${String(plano)}`) === '1')).toEqual(mapMask);
      expect(loQueDice(estado, 'read-map')).toBe(String(readMap));
      expect(loQueDice(estado, 'bit-mask-0')).toBe(bitMask === 0 ? '0' : '1');
      expect(`${loQueDice(estado, 'inicio-0')}${loQueDice(estado, 'inicio-1')}`).toBe(estado.inicio.join(''));
      expect(loQueDice(estado, 'lector-copia')).toBe(estado.copia);
    }
  });

  it('cada caso de la lámina tiene un estado por paso', () => {
    expect(Object.keys(CASOS).toSorted()).toEqual(lamina.recorridos.map(({ id }) => id).toSorted());
    for (const { id, pasos: escritos } of lamina.recorridos) expect(pasos(id)).toHaveLength(escritos.length);
  });
});

describe('los casos', () => {
  it('pintar la columna 6 cambia un byte, y no se ve hasta que se vuelve a leer', () => {
    const [enLaVentana, escrito, visto] = [paso('un-pixel', 3), paso('un-pixel', 4), paso('un-pixel', 5)];
    expect(cambian(enLaVentana.tarjeta.memoria, escrito.tarjeta.memoria)).toEqual([6]);
    expect(escrito.tarjeta.memoria[6]).toBe(EL_ROJO);
    expect(escrito.pantalla.primera[6]).toBe(NUBE);
    expect(visto.pantalla.primera[6]).toBe(EL_ROJO);
  });

  it('con 1111, un byte pinta de la columna 4 a la 7', () => {
    const [antes, despues] = [paso('cuatro-de-golpe', 3), paso('cuatro-de-golpe', 4)];
    expect(cambian(antes.tarjeta.memoria, despues.tarjeta.memoria)).toEqual([4, 5, 7]);
    expect(enLaDireccion(despues.tarjeta.memoria, 1)).toEqual([EL_ROJO, EL_ROJO, EL_ROJO, EL_ROJO]);
  });

  it('con 0000 no lo guarda nadie', () => {
    const [primero, , ultimo] = pasos('nadie-lo-guarda');
    expect(ultimo?.tarjeta.memoria).toEqual(primero?.tarjeta.memoria);
    expect(ultimo?.byte.donde).toBe('entregado');
  });

  it('el tramo pinta de la columna 3 a la 13 con cuatro escrituras', () => {
    const { memoria } = paso('un-tramo', 5).tarjeta;
    expect(memoria.flatMap((color, x) => (color === EL_ROJO ? [x] : []))).toEqual([
      3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
    ]);
  });

  it('leer la columna 6 le da al procesador un 4, y los cuatro latches se llenan', () => {
    const ultimo = paso('leer-un-pixel', 4);
    expect(recibe(ultimo.tarjeta)).toBe(EL_ROJO);
    expect(ultimo.byte).toEqual({ vale: String(EL_ROJO), donde: 'procesador' });
  });

  it('la copia deja en las columnas 12 a 15 lo que hay en las 4 a 7', () => {
    const { memoria } = paso('copiar-cuatro', 5).tarjeta;
    expect(memoria.slice(12, 16)).toEqual(memoria.slice(4, 8));
  });

  it('con los restos distintos, los latches dejan la copia una columna antes de lo pedido', () => {
    const origen = COMETA.slice(4, 8);
    expect(paso('restos-distintos', 3).tarjeta.memoria.slice(8, 12)).toEqual(origen);
    expect(paso('restos-distintos', 5).tarjeta.memoria.slice(9, 13)).toEqual(origen);
    expect(paso('restos-distintos', 5).tarjeta.memoria[8]).toBe(CIELO);
  });

  it('sin devolver el Bit Mask a ff se guarda lo del latch, y después, lo pedido', () => {
    const [olvidado, arreglado] = [paso('olvidar-el-bit-mask', 4), paso('olvidar-el-bit-mask', 5)];
    expect(olvidado.tarjeta.memoria[9]).toBe(olvidado.tarjeta.latches?.[1]);
    expect(olvidado.tarjeta.memoria[9]).not.toBe(EL_ROJO);
    expect(arreglado.tarjeta.memoria[9]).toBe(EL_ROJO);
  });

  it('al cambiar la casilla 4 no se toca ningún plano, y lo ya pintado sigue rojo hasta la imagen siguiente', () => {
    const [primero, , aMedias, ultimo] = pasos('cambiar-la-casilla');
    expect(ultimo?.tarjeta.memoria).toEqual(primero?.tarjeta.memoria);
    expect(new Set(aMedias?.pantalla.cuatro).size).toBe(2);
    expect(new Set(ultimo?.pantalla.cuatro).size).toBe(1);
  });

  it('un 1 en el inicio corre la imagen cuatro columnas, y no antes de que la lectura lo copie', () => {
    const corridas = pasos('cambiar-el-inicio').map(({ pantalla }) => pantalla.corrida[0]);
    expect(corridas).toEqual([0, 0, 0, -4]);
    expect(paso('cambiar-el-inicio', 4).pantalla.primera.slice(0, 12)).toEqual(COMETA.slice(4));
  });

  it('si el sincronismo cae entre los dos bytes, la lectura copia el alto nuevo y el bajo viejo', () => {
    expect(paso('medio-inicio', 1).inicio).toEqual(['00', '00']);
    expect(paso('medio-inicio', 3).copia).toBe('4b00');
    expect(paso('medio-inicio', 4).inicio).toEqual(['4b', '50']);
    expect(Number.parseInt('4b00', 16)).toBe((320 * 240) / 4);
    expect(Number.parseInt('4b50', 16) - Number.parseInt('4b00', 16)).toBe(320 / 4);
  });

  it('si la cometa se mueve con el haz a media imagen, arriba queda la vieja y abajo la nueva', () => {
    const { corrida } = paso('dibujar-donde-se-ve', 3).pantalla;
    expect(corrida).toEqual([0, 0, 0, 0, 0, 4, 4, 4, 4, 4]);
  });

  it('lo que se dibuja en la página que no se enseña no sale hasta que la lectura copia el inicio', () => {
    const [antes, dibujada, pedida, copiada, ultima] = pasos('cambiar-de-pagina');
    expect(antes?.tarjeta.memoria).toEqual(COMETA);
    expect(cambian(COMETA, dibujada?.tarjeta.memoria ?? [])).not.toEqual([]);
    for (const estado of [antes, dibujada, pedida, copiada]) {
      expect(estado?.pantalla.primera).toEqual(antes?.pantalla.primera);
      expect(new Set(estado?.pantalla.corrida)).toEqual(new Set([2]));
    }
    expect([pedida?.copia, copiada?.copia]).toEqual(['4b00', '0000']);
    // Solo cambia el byte de arriba, y por eso no puede quedar a medias.
    expect([antes?.inicio, pedida?.inicio]).toEqual([
      ['4b', '00'],
      ['00', '00'],
    ]);
    expect(ultima?.pantalla.primera).toEqual(ultima?.tarjeta.memoria);
    expect(new Set(ultima?.pantalla.corrida)).toEqual(new Set([4]));
  });

  it('el byte que espera entra después de la lectura, y por eso no sale en esa imagen', () => {
    const [leyendo, dentro] = [paso('esperar-turno', 2), paso('esperar-turno', 3)];
    expect(leyendo.sale).toEqual([NUBE, NUBE, NUBE, NUBE]);
    expect(dentro.tarjeta.memoria[6]).toBe(EL_ROJO);
    expect(dentro.pantalla.primera[6]).toBe(NUBE);
  });
});

it('la casilla 4 tiene mucho rojo y nada más', () => {
  expect(loQueDice(REPOSO, 'casilla-numero')).toBe(String(EL_ROJO));
  expect(['rojo', 'verde', 'azul'].map((cual) => loQueDice(REPOSO, `casilla-${cual}`))).toEqual([
    '63 rojo',
    '0 verde',
    '0 azul',
  ]);
});
