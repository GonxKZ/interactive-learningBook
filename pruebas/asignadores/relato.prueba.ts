/** Lo que se lee al usar los dos instrumentos, palabra por palabra. Quien cambie una frase la leerá aquí entera. */
import { describe, expect, test } from 'vitest';
import { mesaDeLaArena } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import type {
  Accion as AccionDeArena,
  Estado as EstadoDeArena,
} from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import { mesaDelBuddy } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import type {
  Accion as AccionDelBuddy,
  Estado as EstadoDelBuddy,
} from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import { contar, ficha } from './relato.ts';
import type { Paso } from './relato.ts';

const ultimo = <Estado>(pasos: readonly Paso<Estado>[]): Estado => {
  const paso = pasos.at(-1);
  if (paso === undefined) throw new Error('la historia está vacía');
  return paso.despues;
};

describe('el sistema buddy', () => {
  const { motor } = mesaDelBuddy;
  const VACIO = motor.iniciar({ lleno: false, guion: [] });
  const pedir = (kib: number): AccionDelBuddy => ({ tipo: 'pedir', kib });
  const liberar = (letra: string): AccionDelBuddy => ({ tipo: 'liberar', letra });
  const historia = (
    desde: EstadoDelBuddy,
    ...acciones: readonly AccionDelBuddy[]
  ): readonly Paso<EstadoDelBuddy>[] =>
    contar(motor, desde, acciones, ({ tarea }): AccionDelBuddy | null =>
      tarea === null ? null : { tipo: 'seguir' },
    );
  const repartido = ultimo(historia(VACIO, pedir(5), pedir(12), pedir(3), pedir(20), liberar('b')));

  test('cuenta cada corte, cada entrega y cada unión', () => {
    const pasos = historia(
      VACIO,
      { tipo: 'seguir' },
      ...[5, 12, 7, 20].map(pedir),
      liberar('b'),
      pedir(17),
      liberar('a'),
      pedir(32),
      liberar('c'),
      liberar('d'),
      pedir(64),
      liberar('e'),
    );
    expect(pasos.map(({ texto }) => texto)).toEqual([
      'No queda nada a medias → No hay nada a medias.',
      'Se piden 5 KiB → `a` pide 5 KiB, que van en un bloque de 8. El hueco más pequeño que sirve mide 64 KiB, y hay que partirlo hasta llegar a 8.',
      'El bloque de 64 KiB se parte por la mitad → El bloque de 64 KiB se parte en dos de 32. El que empieza en el KiB 32 se queda libre.',
      'El bloque de 32 KiB se parte por la mitad → El bloque de 32 KiB se parte en dos de 16. El que empieza en el KiB 16 se queda libre.',
      'El bloque de 16 KiB se parte por la mitad → El bloque de 16 KiB se parte en dos de 8. El que empieza en el KiB 8 se queda libre.',
      '`a` recibe el bloque de 8 KiB → `a` se lleva los 8 KiB que empiezan en el KiB 0. Había pedido 5, y 3 se pierden dentro.',
      'Se piden 12 KiB → `b` pide 12 KiB, que van en un bloque de 16. El hueco más pequeño que sirve mide 16 KiB, y es justo de ese tamaño.',
      '`b` recibe el bloque de 16 KiB → `b` se lleva los 16 KiB que empiezan en el KiB 16. Había pedido 12, y 4 se pierden dentro.',
      'Se piden 7 KiB → `c` pide 7 KiB, que van en un bloque de 8. El hueco más pequeño que sirve mide 8 KiB, y es justo de ese tamaño.',
      '`c` recibe el bloque de 8 KiB → `c` se lleva los 8 KiB que empiezan en el KiB 8. Había pedido 7, y 1 se pierde dentro.',
      'Se piden 20 KiB → `d` pide 20 KiB, que van en un bloque de 32. El hueco más pequeño que sirve mide 32 KiB, y es justo de ese tamaño.',
      '`d` recibe el bloque de 32 KiB → `d` se lleva los 32 KiB que empiezan en el KiB 32. Había pedido 20, y 12 se pierden dentro.',
      'Se libera `b` → `b` libera los 16 KiB que empiezan en el KiB 16. Su pareja es la que empieza en el KiB 0, y no está libre entera.',
      'Se piden 17 KiB → No hay sitio para 17 KiB, que necesitan un bloque de 32. Quedan libres 16 KiB, y ningún bloque es bastante grande.',
      'Se libera `a` → `a` libera los 8 KiB que empiezan en el KiB 0. Su pareja es la que empieza en el KiB 8, y no está libre entera.',
      'Se piden 32 KiB → No hay sitio para 32 KiB. Quedan libres 24 KiB, y ningún bloque es bastante grande.',
      'Se libera `c` → `c` libera los 8 KiB que empiezan en el KiB 8. Su pareja también está libre, así que van a juntarse.',
      'Se juntan los dos bloques de 8 KiB que forman pareja → Los dos bloques de 8 KiB se juntan en uno de 16, que también tiene libre a su pareja.',
      'Se juntan los dos bloques de 16 KiB que forman pareja → Los dos bloques de 16 KiB se juntan en uno de 32, que no puede juntarse, porque su pareja no está libre.',
      'Se libera `d` → `d` libera los 32 KiB que empiezan en el KiB 32. Su pareja también está libre, así que van a juntarse.',
      'Se juntan los dos bloques de 32 KiB que forman pareja → Los dos bloques de 32 KiB se juntan en uno de 64, que es el terreno entero.',
      'Se piden 64 KiB → `e` pide 64 KiB, que van en un bloque de 64. El hueco más pequeño que sirve mide 64 KiB, y es justo de ese tamaño.',
      '`e` recibe el bloque de 64 KiB → `e` se lleva los 64 KiB que empiezan en el KiB 0. Es justo lo que había pedido.',
      'Se libera `e` → `e` libera los 64 KiB que empiezan en el KiB 0. Era el terreno entero.',
    ]);
  });

  test('explica el terreno, los bloques y las listas', () => {
    const piezas = [
      'terreno',
      'listas',
      'sin-servir',
      'bloque-0-1',
      'bloque-3-0',
      'bloque-4-2',
      'orden-0',
      'orden-1',
      'orden-4',
    ];
    expect(piezas.map((id) => ficha(motor.examinar(repartido, id)))).toEqual([
      'El terreno (en el dibujo): 20 KiB libres de 64. Los 64 KiB que se reparten, en 16 páginas de 4 KiB, con los bloques que hay ahora.\nSe pierde por redondeo: 16 KiB (ilustracion)\ncontiene bloque-0-1 bloque-2-0 bloque-3-0 bloque-4-2 bloque-8-3',
      'Las listas de huecos (en el dibujo): 2 bloques. Una lista por cada tamaño. Linux enseña lo que mide cada una en `/proc/buddyinfo`.\ndescribe terreno: Dicen qué bloques están libres.\ncontiene orden-0 orden-1 orden-2 orden-3 orden-4',
      'Peticiones sin servir (en el dibujo): 0. Las que no encontraron un bloque libre bastante grande, aunque sumando huecos hubiera sitio.',
      'KiB 0 a 8 (en terreno): `a`, que pidió 5 KiB. Un bloque de 8 KiB. Su pareja empieza en el KiB 8, y entre los dos sitios solo cambia el bit que vale 8.\nEmpieza en: 0 KiB, 000000 en binario (ilustracion)\nSu pareja: 8 KiB, 001000 en binario (ilustracion)\nSe pierde dentro: 3 KiB (ilustracion)',
      'KiB 12 a 16 (en terreno): libre. Un bloque de 4 KiB. Su pareja empieza en el KiB 8, y entre los dos sitios solo cambia el bit que vale 4.\nEmpieza en: 12 KiB, 001100 en binario (ilustracion)\nSu pareja: 8 KiB, 001000 en binario (ilustracion)\nespera bloque-2-0: Es su pareja. Cuando quede libre se juntarán en un bloque de 8 KiB.',
      'KiB 16 a 32 (en terreno): libre. Un bloque de 16 KiB. Su pareja empieza en el KiB 0, y entre los dos sitios solo cambia el bit que vale 16.\nEmpieza en: 16 KiB, 010000 en binario (ilustracion)\nSu pareja: 0 KiB, 000000 en binario (ilustracion)\nespera bloque-0-1: Su pareja está partida y este bloque ocupa un trozo. No se juntarán hasta que esté entera y libre.',
      'Huecos de 4 KiB (en listas): 1 bloque. La lista de los bloques libres de orden 0, que miden 1 página. Para servir una petición de ese tamaño se mira primero aquí.\napunta bloque-3-0: Está en la lista porque nadie lo usa.',
      'Huecos de 8 KiB (en listas): ninguno. La lista de los bloques libres de orden 1, que miden 2 páginas. Para servir una petición de ese tamaño se mira primero aquí.',
      'Huecos de 64 KiB (en listas): ninguno. La lista de los bloques libres de orden 4, que miden 16 páginas. Para servir una petición de ese tamaño se mira primero aquí.',
    ]);
  });

  test('explica los bloques que están a medias', () => {
    const elegido = motor.reducir(VACIO, pedir(5)).estado;
    const partido = motor.reducir(elegido, { tipo: 'seguir' }).estado;
    const juntandose = motor.reducir(ultimo(historia(repartido, liberar('a'))), liberar('c')).estado;
    expect([
      ficha(motor.examinar(elegido, 'bloque-0-4')),
      ficha(motor.examinar(partido, 'bloque-0-3')),
      ficha(motor.examinar(juntandose, 'bloque-2-0')),
      ficha(motor.examinar(juntandose, 'bloque-3-0')),
    ]).toEqual([
      'KiB 0 a 64 (en terreno): elegido para `a`. Un bloque de 64 KiB. Es el terreno entero, así que no tiene pareja.\nEmpieza en: 0 KiB, 000000 en binario (ilustracion)',
      'KiB 0 a 32 (en terreno): elegido para `a`. Un bloque de 32 KiB. Su pareja empieza en el KiB 32, y entre los dos sitios solo cambia el bit que vale 32.\nEmpieza en: 0 KiB, 000000 en binario (ilustracion)\nSu pareja: 32 KiB, 100000 en binario (ilustracion)\nespera bloque-8-3: Es su pareja. Acaban de separarse, y volverán a ser un bloque de 64 KiB cuando las dos estén libres.',
      'KiB 8 a 12 (en terreno): libre, a punto de juntarse. Un bloque de 4 KiB. Su pareja empieza en el KiB 12, y entre los dos sitios solo cambia el bit que vale 4.\nEmpieza en: 8 KiB, 001000 en binario (ilustracion)\nSu pareja: 12 KiB, 001100 en binario (ilustracion)\nespera bloque-3-0: Es su pareja. También está libre, y en el próximo paso serán un bloque de 8 KiB.',
      'KiB 12 a 16 (en terreno): libre. Un bloque de 4 KiB. Su pareja empieza en el KiB 8, y entre los dos sitios solo cambia el bit que vale 4.\nEmpieza en: 12 KiB, 001100 en binario (ilustracion)\nSu pareja: 8 KiB, 001000 en binario (ilustracion)\nespera bloque-2-0: Es su pareja. También está libre, y en el próximo paso serán un bloque de 8 KiB.',
    ]);
  });
});

describe('la arena que reserva direcciones', () => {
  const { motor } = mesaDeLaArena;
  const NUEVA = motor.iniciar({ guion: [] });
  const pedir = (bytes: number): AccionDeArena => ({ tipo: 'pedir', bytes });
  const escribir = (letra: string): AccionDeArena => ({ tipo: 'escribir', letra });
  const MARCAR: AccionDeArena = { tipo: 'marcar' };
  const VOLVER: AccionDeArena = { tipo: 'volver' };
  const VACIAR: AccionDeArena = { tipo: 'vaciar' };
  const ENTREGAR: AccionDeArena = { tipo: 'entregar' };
  const historia = (...acciones: readonly AccionDeArena[]): readonly Paso<EstadoDeArena>[] =>
    contar(motor, NUEVA, acciones);

  test('cuenta qué medida mueve cada acción', () => {
    const pasos = historia(
      VOLVER,
      pedir(1),
      escribir('a'),
      escribir('a'),
      MARCAR,
      MARCAR,
      pedir(16),
      escribir('b'),
      pedir(9000),
      escribir('c'),
      pedir(70_000),
      escribir('d'),
      ENTREGAR,
      VOLVER,
      ENTREGAR,
      pedir(4000),
      escribir('e'),
      MARCAR,
      VOLVER,
      ...[1, 1, 1, 1].map(pedir),
      VACIAR,
      VACIAR,
      ENTREGAR,
      pedir(10_000),
      escribir('j'),
      pedir(7000),
      escribir('k'),
      ...[1, 1].map(pedir),
      VACIAR,
    );
    expect(pasos.map(({ texto }) => texto)).toEqual([
      'Se intenta volver a una marca → No hay ninguna marca apuntada a la que volver.',
      'Se pide 1 byte → `a` ocupa 1 byte, redondeado a 16, desde el byte 0. El avance pasa a 16. Pasa de lo que se podía usar, y la arena compromete otros 64 KiB. Todavía no hay marcos detrás.',
      'El programa escribe en `a` → El programa escribe `a` entero, que está en una sola página. La página no tenía marco, y llega con un fallo de página.',
      'El programa escribe en `a` → `a` ya estaba escrito. Sus páginas tienen marco y no pasa nada nuevo.',
      'Se apunta el avance → La marca se queda en el byte 16, donde está el avance.',
      'Se apunta el avance → La marca ya está en ese byte.',
      'Se piden 16 bytes → `b` ocupa 16 bytes, desde el byte 16. El avance pasa a 32.',
      'El programa escribe en `b` → El programa escribe `b` entero, que está en una sola página. La página ya tenía marco, y no hace falta más.',
      'Se piden 9000 bytes → `c` ocupa 9000 bytes, redondeados a 9008, desde el byte 32. El avance pasa a 9040.',
      'El programa escribe en `c` → El programa escribe `c` entero, que ocupa 3 páginas. 2 no tenían marco, y cada una llega con un fallo de página.',
      'Se piden 70\u202f000 bytes → `d` ocupa 70\u202f000 bytes, desde el byte 9040. El avance pasa a 79\u202f040. Pasa de lo que se podía usar, y la arena compromete otros 64 KiB. Todavía no hay marcos detrás.',
      'El programa escribe en `d` → El programa escribe `d` entero, que ocupa 18 páginas. 17 no tenían marco, y cada una llega con un fallo de página.',
      'Se entregan las páginas que ya no hacen falta → No hay nada que entregar. Todas las páginas con marco están antes del avance.',
      'Se vuelve a la marca del byte 16 → La arena vuelve a la marca y el avance pasa a 16. Dejan de contar `b`, `c` y `d`, y los marcos se quedan donde estaban.',
      'Se entregan las páginas que ya no hacen falta → `madvise` entrega al sistema operativo las 19 páginas que ya no usa nadie, 76 KiB. Las direcciones siguen comprometidas.',
      'Se piden 4000 bytes → `e` ocupa 4000 bytes, desde el byte 16. El avance pasa a 4016.',
      'El programa escribe en `e` → El programa escribe `e` entero, que está en una sola página. La página ya tenía marco, y no hace falta más.',
      'Se apunta el avance → La marca se queda en el byte 4016, donde está el avance.',
      'Se vuelve a la marca del byte 4016 → El avance ya estaba en la marca, así que no se suelta nada.',
      'Se pide 1 byte → `f` ocupa 1 byte, redondeado a 16, desde el byte 4016. El avance pasa a 4032.',
      'Se pide 1 byte → `g` ocupa 1 byte, redondeado a 16, desde el byte 4032. El avance pasa a 4048.',
      'Se pide 1 byte → `h` ocupa 1 byte, redondeado a 16, desde el byte 4048. El avance pasa a 4064.',
      'Se pide 1 byte → `i` ocupa 1 byte, redondeado a 16, desde el byte 4064. El avance pasa a 4080.',
      'Se vacía la arena → La arena se vacía y el avance pasa a 0. Dejan de contar 6 objetos, y los marcos se quedan donde estaban.',
      'Se vacía la arena → La arena ya está vacía.',
      'Se entregan las páginas que ya no hacen falta → `madvise` entrega al sistema operativo la página que ya no usa nadie, 4 KiB. Las direcciones siguen comprometidas.',
      'Se piden 10\u202f000 bytes → `j` ocupa 10\u202f000 bytes, desde el byte 0. El avance pasa a 10\u202f000.',
      'El programa escribe en `j` → El programa escribe `j` entero, que ocupa 3 páginas. Ninguna tenía marco, y cada una llega con un fallo de página.',
      'Se piden 7000 bytes → `k` ocupa 7000 bytes, redondeados a 7008, desde el byte 10\u202f000. El avance pasa a 17\u202f008.',
      'El programa escribe en `k` → El programa escribe `k` entero, que ocupa 3 páginas. 2 no tenían marco, y cada una llega con un fallo de página.',
      'Se pide 1 byte → `l` ocupa 1 byte, redondeado a 16, desde el byte 17\u202f008. El avance pasa a 17\u202f024.',
      'Se pide 1 byte → `m` ocupa 1 byte, redondeado a 16, desde el byte 17\u202f024. El avance pasa a 17\u202f040.',
      'Se vacía la arena → La arena se vacía y el avance pasa a 0. Dejan de contar `j`, `k`, `l` y `m`, y los marcos se quedan donde estaban.',
    ]);
  });

  test('explica cada pieza', () => {
    const estado = ultimo(historia(pedir(5000), escribir('a'), MARCAR, pedir(100_000)));
    const piezas = [
      ...['reserva', 'avance', 'comprometido', 'residente', 'objetos', 'marca'],
      ...['tramo-1', 'tramo-2', 'objeto-a', 'objeto-b', 'pagina-1', 'pagina-2'],
    ];
    expect(piezas.map((id) => ficha(motor.examinar(estado, id)))).toEqual([
      'Las direcciones reservadas (en el dibujo): 1024 KiB. Un tramo de direcciones que no usará nadie más. Reservarlo no gasta memoria física.\ncontiene tramo-0 tramo-1 tramo-2 tramo-3 tramo-4 tramo-5 tramo-6 tramo-7 tramo-8 tramo-9 tramo-10 tramo-11 tramo-12 tramo-13 tramo-14 tramo-15',
      'El avance (en el dibujo): byte 105\u202f008. El primer byte sin repartir. Pedir lo adelanta y vaciar lo devuelve al principio.\napunta tramo-1: Aquí irá el próximo objeto.',
      'Lo comprometido (en el dibujo): 128 KiB. Las direcciones que ya se pueden leer y escribir. Crece de 64 en 64 KiB y aquí no baja nunca.\ndescribe reserva: Dice cuántos tramos tienen permiso.',
      'La memoria residente (en el dibujo): 8 KiB. La memoria física que gasta la arena, contada en páginas con marco. Solo sube cuando se escribe.\ndescribe reserva: Dice cuántas páginas tienen marco.',
      'Los objetos (en el dibujo): 2. Lo que se ha pedido y todavía cuenta, en el orden en que se pidió.\ncontiene objeto-a objeto-b',
      'La marca (en el dibujo): byte 5008. Un avance antiguo que el programa se ha guardado para poder volver a él.\napunta tramo-0: Volver lleva el avance hasta aquí.',
      'Tramo 1 (en reserva): con permiso, 0 de 16 páginas con marco. Sus 64 KiB se pueden leer y escribir. Cada página tendrá marco cuando se toque.\nEmpieza en: byte 65\u202f536 (ilustracion)\ncontiene pagina-16 pagina-17 pagina-18 pagina-19 pagina-20 pagina-21 pagina-22 pagina-23 pagina-24 pagina-25 pagina-26 pagina-27 pagina-28 pagina-29 pagina-30 pagina-31',
      'Tramo 2 (en reserva): sin permiso. Son 64 KiB de direcciones apartadas. Tocarlas ahora mataría el programa.\nEmpieza en: byte 131\u202f072 (ilustracion)',
      'Objeto a (en objetos): 5000 bytes, escrito. Va del byte 0 al 5007. La arena no apunta en ningún sitio que existe. Solo lo sabe quien guardó su dirección.\nSe pierde al redondear: 8 bytes (ilustracion)\nnecesita pagina-0: Empieza en esta página, y sin marco no hay dónde escribirlo.',
      'Objeto b (en objetos): 100\u202f000 bytes, sin escribir. Va del byte 5008 al 105\u202f007. La arena no apunta en ningún sitio que existe. Solo lo sabe quien guardó su dirección.\nSe pierde al redondear: 0 bytes (ilustracion)\nnecesita pagina-1: Empieza en esta página, y sin marco no hay dónde escribirlo.',
      'Página 1 (en tramo-0): con marco. Tiene detrás 4 KiB de memoria física desde la primera vez que se escribió en ella.\nEmpieza en: byte 4096 (ilustracion)',
      'Página 2 (en tramo-0): sin marco. Se puede usar, pero no gasta memoria física hasta que alguien la toque.\nEmpieza en: byte 8192 (ilustracion)',
    ]);
  });

  test('cuando está llena, el avance y la marca ya no señalan ningún tramo', () => {
    const estado = ultimo(historia(pedir(1_048_576), MARCAR));
    const piezas = ['avance', 'marca', 'objetos', 'tramo-15', 'pagina-255'];
    expect(piezas.map((id) => ficha(motor.examinar(estado, id)))).toEqual([
      'El avance (en el dibujo): byte 1\u202f048\u202f576. El primer byte sin repartir. Pedir lo adelanta y vaciar lo devuelve al principio.',
      'La marca (en el dibujo): byte 1\u202f048\u202f576. Un avance antiguo que el programa se ha guardado para poder volver a él.',
      'Los objetos (en el dibujo): uno. Lo que se ha pedido y todavía cuenta, en el orden en que se pidió.\ncontiene objeto-a',
      'Tramo 15 (en reserva): con permiso, 0 de 16 páginas con marco. Sus 64 KiB se pueden leer y escribir. Cada página tendrá marco cuando se toque.\nEmpieza en: byte 983\u202f040 (ilustracion)\ncontiene pagina-240 pagina-241 pagina-242 pagina-243 pagina-244 pagina-245 pagina-246 pagina-247 pagina-248 pagina-249 pagina-250 pagina-251 pagina-252 pagina-253 pagina-254 pagina-255',
      'Página 255 (en tramo-15): sin marco. Se puede usar, pero no gasta memoria física hasta que alguien la toque.\nEmpieza en: byte 1\u202f044\u202f480 (ilustracion)',
    ]);
  });

  test('no responde por piezas que no existen', () => {
    const estado = ultimo(historia(pedir(100_000)));
    const raros = [
      'tramo-02',
      'tramo-16',
      'tramo-1/x',
      'xtramo-1',
      'pagina-',
      'pagina-32',
      'objeto-z',
      'nada',
      'constructor',
    ];
    expect(raros.map((id) => motor.examinar(estado, id))).toEqual(raros.map(() => null));
  });
});
