/** Lo que se lee al usar el instrumento, palabra por palabra. Quien cambie una frase la leerá aquí entera. */
import { describe, expect, test } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDelProductor } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';
import type { Hilo, Reparto } from './reparto.ts';

const { motor } = mesaDelProductor;
const pedir = (hilo: Hilo, cuantos: number): Accion => ({ tipo: 'pedir', hilo, cuantos });
const liberar = (hilo: Hilo, objeto: string): Accion => ({ tipo: 'liberar', hilo, objeto });
const liberarTodos = (hilo: Hilo): Accion => ({ tipo: 'liberar-todos', hilo });

interface Historia {
  readonly textos: readonly string[];
  readonly estado: Estado;
}

function historia(reparto: Reparto, ...acciones: readonly Accion[]): Historia {
  let estado = motor.iniciar({ reparto, guion: [] });
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    textos.push(
      `${motor.describir(accion, estado)} → ${paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')}`,
    );
    ({ estado } = paso);
  }
  return { textos, estado };
}

/** Una pieza en una línea, con lo que enseña. */
function ficha({ examinada }: { readonly examinada: PiezaViva | null }): string {
  if (examinada === null) return 'no existe';
  const { padre, nombre, valor, explicacion, relaciones, partes } = examinada;
  return [
    `${nombre} (en ${padre ?? 'el dibujo'}): ${valor}. ${explicacion}`,
    ...relaciones.map((relacion) => `${relacion.tipo} ${relacion.hacia}: ${relacion.explicacion}`),
    ...(partes.length === 0 ? [] : [`contiene ${partes.join(' ')}`]),
  ].join('\n');
}
const leer = (estado: Estado, ...ids: readonly string[]): readonly string[] =>
  ids.map((id) => ficha({ examinada: motor.examinar(estado, id) }));

describe('lo que se cuenta', () => {
  test('cuando quien libera se lo queda', () => {
    expect(historia('se-lo-queda', pedir(1, 4), liberarTodos(2), pedir(1, 1), pedir(2, 1)).textos).toEqual([
      'El hilo 1 pide cuatro bloques → El hilo 1 no encuentra ningún bloque libre. Le pide al sistema otro trozo, el 1. El hilo 1 tiene bloques libres a mano, y ahí van `a`, `b`, `c` y `d`.',
      'El hilo 2 libera todos los bloques en uso → El hilo 2 libera `a`, `b`, `c` y `d` y los pone en su propia lista.',
      'El hilo 1 pide un bloque → El hilo 1 no encuentra ningún bloque libre. Le pide al sistema otro trozo, el 2. El hilo 1 tiene un bloque libre a mano, y ahí va `e`.',
      'El hilo 2 pide un bloque → El hilo 2 tiene un bloque libre a mano, y ahí va `f`.',
    ]);
  });

  test('cuando cada bloque vuelve a quien lo pidió', () => {
    const { textos } = historia(
      'a-su-dueno',
      pedir(1, 4),
      liberar(1, 'a'),
      liberar(2, 'b'),
      pedir(1, 2),
      liberarTodos(2),
      pedir(1, 1),
    );
    expect(textos.slice(1)).toEqual([
      'El hilo 1 libera `a` → El hilo 1 libera `a` y lo pone en su propia lista.',
      'El hilo 2 libera `b` → El hilo 2 libera `b` y lo deja en el buzón del hilo 1, que es quien lo pidió.',
      'El hilo 1 pide dos bloques → El hilo 1 tiene un bloque libre a mano, y ahí va `e`. El hilo 1 se ha quedado sin bloques en su lista. Mira el buzón y se lleva de una vez el que hay. El hilo 1 tiene un bloque libre a mano, y ahí va `f`.',
      'El hilo 2 libera todos los bloques en uso → El hilo 2 libera `c`, `d`, `e` y `f` y los deja en el buzón del hilo 1, que es quien los pidió.',
      'El hilo 1 pide un bloque → El hilo 1 se ha quedado sin bloques en su lista. Mira el buzón y se lleva de una vez los cuatro bloques que hay. El hilo 1 tiene un bloque libre a mano, y ahí va `g`.',
    ]);
  });

  test('cuando reparte Hoard', () => {
    const { textos } = historia(
      'hoard',
      pedir(1, 4),
      pedir(1, 4),
      ...['a', 'b', 'e', 'f', 'c'].map((letra) => liberar(2, letra)),
      liberarTodos(1),
      pedir(2, 1),
    );
    expect(textos.slice(2, 3)).toEqual([
      'El hilo 2 libera `a` → El hilo 2 libera `a`, y su bloque queda libre en el trozo del que salió.',
    ]);
    expect(textos.slice(6)).toEqual([
      'El hilo 2 libera `c` → El hilo 2 libera `c`, y su bloque queda libre en el trozo del que salió. El montón del hilo 1 tiene demasiado sin usar, y su trozo más vacío, el 1, se va al global con un objeto dentro.',
      'El hilo 1 libera todos los bloques en uso → El hilo 1 libera `d`, `g` y `h`, y cada bloque queda libre en el trozo del que salió.',
      'El hilo 2 pide un bloque → En los trozos del hilo 2 no queda sitio, y en el montón global sí. El trozo 1 pasa a ser suyo. El hilo 2 tiene un bloque libre a mano, y ahí va `i`.',
    ]);
  });

  test('un trozo vacío se va sin decir quién lleva dentro', () => {
    const { textos } = historia('hoard', pedir(1, 4), pedir(1, 4), liberarTodos(1));
    expect(textos.at(-1)).toContain('y su trozo más vacío, el 1, se va al global.');
  });

  test('cambiar de reparto', () => {
    const { textos } = historia(
      'hoard',
      pedir(1, 1),
      { tipo: 'elegir', reparto: 'se-lo-queda' },
      { tipo: 'elegir', reparto: 'a-su-dueno' },
      { tipo: 'elegir', reparto: 'hoard' },
    );
    expect(textos.slice(1)).toEqual([
      'Se vacía todo y se empieza otra vez con este reparto: cada hilo se queda lo que libera → Todo vacío. Ahora el reparto es este: cada hilo se queda lo que libera.',
      'Se vacía todo y se empieza otra vez con este reparto: cada bloque vuelve al hilo que lo pidió → Todo vacío. Ahora el reparto es este: cada bloque vuelve al hilo que lo pidió.',
      'Se vacía todo y se empieza otra vez con este reparto: Hoard → Todo vacío. Ahora el reparto es este: Hoard.',
    ]);
  });
});

describe('lo que dice cada pieza', () => {
  test('con buzones', () => {
    const { estado } = historia('a-su-dueno', pedir(1, 3), liberar(2, 'a'), liberar(2, 'b'));
    expect(motor.piezas(estado)).toEqual(['hilo-1', 'hilo-2', 'sistema']);
    expect(leer(estado, 'hilo-1', 'lista-1', 'buzon-1', 'buzon-2', 'trozo-1')).toEqual([
      'El montón del hilo 1 (en el dibujo): un trozo, 1 de 4 bloques en uso. Lo que ha pedido al sistema el hilo 1, y los bloques libres que tiene a mano.\ncontiene lista-1 buzon-1 trozo-1',
      'La lista del hilo 1 (en hilo-1): un bloque a mano. Solo la toca su hilo, así que no necesita cerrojo. El último que entra es el primero que sale.\napunta bloque-1-4: Es el bloque que dará la próxima vez.',
      'El buzón del hilo 1 (en hilo-1): dos bloques sin recoger. Aquí dejan los demás los bloques que pidió este hilo. Es lo único que tocan los dos, con una operación atómica.\napunta bloque-1-2: Es el último bloque que han dejado.',
      'El buzón del hilo 2 (en hilo-2): ningún bloque sin recoger. Aquí dejan los demás los bloques que pidió este hilo. Es lo único que tocan los dos, con una operación atómica.',
      'El trozo 1 (en hilo-1): 1 de 4 bloques en uso. Se pidió al sistema de una vez. No se puede devolver mientras quede un objeto dentro.\ncontiene bloque-1-1 bloque-1-2 bloque-1-3 bloque-1-4',
    ]);
    expect(leer(estado, 'bloque-1-1', 'bloque-1-2', 'bloque-1-3', 'bloque-1-4')).toEqual([
      'El bloque 1 del trozo 1 (en trozo-1): libre, en el buzón del hilo 1. Mientras está libre, guarda dentro la dirección del siguiente de su lista.',
      'El bloque 2 del trozo 1 (en trozo-1): libre, en el buzón del hilo 1. Mientras está libre, guarda dentro la dirección del siguiente de su lista.\napunta bloque-1-1: Es el siguiente de la lista.',
      'El bloque 3 del trozo 1 (en trozo-1): `c`, del hilo 1. Lo pidió el hilo 1, y lo puede liberar cualquiera de los dos.',
      'El bloque 4 del trozo 1 (en trozo-1): libre, en la lista del hilo 1. Mientras está libre, guarda dentro la dirección del siguiente de su lista.',
    ]);
  });

  test('con Hoard', () => {
    const { estado } = historia('hoard', pedir(1, 4), pedir(1, 4), pedir(2, 1), liberarTodos(1));
    expect(motor.piezas(estado)).toEqual(['hilo-1', 'global', 'hilo-2', 'sistema']);
    expect(leer(estado, 'global', 'hilo-1', 'trozo-1', 'bloque-1-1')).toEqual([
      'El montón global (en el dibujo): un trozo, 0 de 4 bloques en uso. Guarda los trozos que les sobran a los otros dos. Quien se queda sin sitio mira aquí antes de pedir al sistema.\ncontiene trozo-1',
      'El montón del hilo 1 (en el dibujo): un trozo, 0 de 4 bloques en uso. El hilo 1 pide a estos trozos. Si hay más de un trozo entero sin usar y más de la cuarta parte de todo, suelta uno.\ncontiene trozo-2',
      'El trozo 1 (en global): 0 de 4 bloques en uso. No lo usa nadie, y el sistema sigue creyendo que hace falta.\ncontiene bloque-1-1 bloque-1-2 bloque-1-3 bloque-1-4',
      'El bloque 1 del trozo 1 (en trozo-1): libre. Lo recibirá quien pida a este trozo.',
    ]);
  });

  test('lo pedido al sistema', () => {
    const { estado } = historia('se-lo-queda', pedir(1, 4), pedir(1, 2), liberar(1, 'a'));
    const sistema = motor.examinar(estado, 'sistema');
    expect(sistema?.valor).toBe('dos trozos');
    expect(sistema?.cifras?.map(({ nombre, valor }) => `${nombre}: ${valor}`)).toEqual([
      'Bloques en uso: 5',
      'En uso a la vez, como mucho: 6',
    ]);
    expect(motor.examinar(motor.iniciar({ reparto: 'hoard', guion: [] }), 'sistema')?.valor).toBe(
      'ningún trozo',
    );
  });

  test('no existe lo que no está en el dibujo', () => {
    const conHoard = historia('hoard', pedir(1, 1)).estado;
    const sinBuzon = historia('se-lo-queda', pedir(1, 1)).estado;
    const raros = [
      'trozo-2',
      'bloque-1-5',
      'bloque-1',
      'bloque-2-1',
      'trozo-1-1',
      'hilo-3',
      'hilo-0',
      'x-1',
      '',
    ];
    expect(leer(conHoard, 'lista-1', 'buzon-1', ...raros)).toEqual(
      Array.from({ length: raros.length + 2 }, () => 'no existe'),
    );
    expect(leer(sinBuzon, 'global', 'buzon-1', ...raros)).toEqual(
      Array.from({ length: raros.length + 2 }, () => 'no existe'),
    );
  });
});
