/**
 * Lo que comparten los dos procesos: el suelo del núcleo y su frontera, el procesador, la terminal, el archivo abierto y,
 * ya fuera del núcleo, el archivo.
 */
import { caja, enCuesta } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { NOTAS, SALIDA } from './casos.ts';
import type { Estado } from './casos.ts';
import { enElProcesador } from './ficha.ts';
import { DE_UN_VALOR, PLANO_DEL_6, PLANO_DEL_7, REGISTROS } from './planos.ts';
import type { Plano, Tramo } from './planos.ts';
import {
  anchoDelCodigo,
  cilindro,
  codigo,
  ENCIMA,
  GRUESO,
  JUNTO,
  ORO,
  paraQueQuepa,
  rotulo,
  siEsta,
  TABLERO,
} from './solidos.ts';
import type { Pieza } from './solidos.ts';

/** El centro de la columna de en medio y lo que mide. */
const COLUMNA: Tramo = [16.3, 8.2];

/* ---- El suelo y la frontera ---- */

const FINO = { canto: 0.03 } as const;
const suelo = (id: string, desde: number, hasta: number, detras: number, delante: number): Solido =>
  caja(
    id,
    null,
    [(desde + hasta) / 2, 0, (detras + delante) / 2],
    [hasta - desde, ORO, delante - detras],
    'oro',
    FINO,
  );
const DELANTE = 14.1;
/** El núcleo es todo lo dorado. El archivo se queda fuera, porque está en el disco. */
export function elSuelo(): readonly Solido[] {
  const conLetra = (uno: Solido, texto: string, [x, z]: readonly [number, number]): Solido => ({
    ...uno,
    impresos: [rotulo(texto, 1.35, [x - uno.en[0], z - uno.en[2]])],
  });
  return [
    suelo('oro-del-fondo', -20.4, 40.2, -3.95, 8),
    conLetra(suelo('oro-de-la-izquierda', -20.4, 11.3, 8, DELANTE), 'núcleo', [-18.1, 13.2]),
    suelo('oro-de-la-derecha', 21.3, 40.2, 8, DELANTE),
  ];
}

/** El cartón en el que van pegadas las tarjetas, con el nombre de la ficha en el borde de delante. */
const tablero = (id: string, pieza: Pieza, desde: number, hasta: number, nombre?: string): Solido =>
  caja(id, pieza, [(desde + hasta) / 2, ORO, 5.02], [hasta - desde, GRUESO, 14.66], 'carton', {
    tono: 0.15,
    aparte: TABLERO,
    turno: 0.6,
    impresos: nombre === undefined ? [] : [rotulo(nombre, 1.4, [0, 6.25])],
  });
export const losTableros = ({ hijo }: Estado): readonly Solido[] => [
  tablero('tablero-6', 'ficha', -20, 3.05, 'ficha del 6'),
  tablero('tablero-de-la-tabla-6', 'ficha', 3.75, 10.35),
  tablero('tablero-de-la-tabla-7', 'hijo', 21.95, 27.35),
  tablero('tablero-7', 'hijo', 27.4, 40, hijo.tiene.numero ? 'ficha del 7' : 'ficha libre'),
];
/** Lo que se ve detrás mientras el 7 no tiene memoria. */
export const elSitioDeLaMemoria = ({ hijo }: Estado): Solido =>
  caja(
    'sitio-7',
    'hijo/memoria',
    [PLANO_DEL_7.memoria[0], 0, -8.3],
    [PLANO_DEL_7.memoria[1] - 0.2, 0.3, 8],
    'carton',
    { tono: -0.25, impresos: hijo.tiene.memoria ? [] : [rotulo('sin memoria', 1.5, [0, 0])] },
  );

const VENTANA = 3.4;
const DEL_CRISTAL = -3.75;
/** Cuando algo choca con ella, la pieza es solo el trozo en el que ha chocado, para que se vea de cerca. */
export function elCristal({ choca }: Estado): readonly Solido[] {
  const trozo = (cual: string, desde: number, hasta: number): Solido =>
    caja(
      `frontera-${cual}`,
      choca === 'frontera' && cual !== 'de-las-instrucciones' ? null : 'frontera',
      [(desde + hasta) / 2, ORO, DEL_CRISTAL],
      [hasta - desde, 2.9, 0.25],
      'vidrio',
      { turno: 0.5, aparte: [0, 0, 2.2] },
    );
  return [
    trozo('de-las-instrucciones', -20, -11.5),
    trozo('izquierda', -11.5, VENTANA - 0.7),
    trozo('derecha', VENTANA + 0.7, 10.2),
    trozo('del-7', 22.5, 39.9),
  ];
}

/* ---- El procesador ---- */

const CARA = 2.6;
export const elProcesador = (): readonly Solido[] => [
  caja('procesador', 'registros', [COLUMNA[0], 0, -8.3], [COLUMNA[1], CARA, 8.2], 'resina', {
    tono: 0.15,
    aparte: JUNTO,
    turno: 0.4,
    impresos: [
      ...REGISTROS.map(({ nombre }, fila) =>
        codigo(nombre, 1.4, [-2.75, enElProcesador(fila)[2] + 8.3], 'claro'),
      ),
      rotulo('procesador', 1.3, [0, 3.2], 'claro'),
    ],
  }),
  ...REGISTROS.map(({ cual, nombre }, fila) => {
    const [x, , z] = enElProcesador(fila);
    return caja(
      `sitio-de-${nombre}`,
      `registros/${cual}`,
      [x, CARA, z],
      [DE_UN_VALOR.ancho + 0.2, 0.05, DE_UN_VALOR.fondo + 0.2],
      'electrodo',
      { aparte: JUNTO, turno: 0.4 },
    );
  }),
];

/* ---- La terminal ---- */

export function laTerminal({ pantalla }: Estado): readonly Solido[] {
  const ancho = COLUMNA[1];
  const cabe = ancho - 0.9;
  const cuerpo = Math.min(...pantalla.map((texto) => paraQueQuepa(texto, cabe, 1.15)));
  return [
    caja('pie-de-la-terminal', 'terminal-abierta', [COLUMNA[0], ORO, -1.2], [5, 1.6, 1], 'aluminio', {
      aparte: JUNTO,
      turno: 0.5,
    }),
    enCuesta(
      caja('terminal', 'terminal-abierta', [COLUMNA[0], ORO, 2.1], [ancho, 0.4, 4.7], 'plastico', {
        aparte: JUNTO,
        turno: 0.5,
        impresos: pantalla.map((texto, i) =>
          codigo(texto, cuerpo, [-cabe / 2 + anchoDelCodigo(texto, cuerpo) / 2, (i - 1) * 1.45], 'claro'),
        ),
      }),
    ),
  ];
}

/* ---- El archivo abierto ---- */

/** Dónde está la ficha de `salida.txt`, y dónde la otra cuando hay dos. */
const ENTERA = { z: 5.2, fondo: 4.8 } as const;
const PARTIDAS = { primera: { z: 4, fondo: 2.2 }, segunda: { z: 6.5, fondo: 2.2 } } as const;
const DEL_DISCO = 2.5;
const ALTO_DE_LA_FICHA = 0.6;
interface Abierto {
  readonly cual: string;
  readonly nombre: string;
  readonly posicion: number | null;
}
const sitioDelAbierto = (cual: string, hayDos: boolean) => {
  if (cual === 'otro') return PARTIDAS.segunda;
  return hayDos ? PARTIDAS.primera : ENTERA;
};
const discoDe = (cual: string, hayDos: boolean): V3 => {
  const { z, fondo } = sitioDelAbierto(cual, hayDos);
  return [COLUMNA[0] - 2.7, ORO + ALTO_DE_LA_FICHA, fondo > 3 ? z + 0.95 : z];
};
function unAbierto({ cual, nombre, posicion }: Abierto, hayDos: boolean): readonly Solido[] {
  const { z, fondo } = sitioDelAbierto(cual, hayDos);
  const entera = fondo > 3;
  // De los archivos que solo se nombran no se explica nada: su ficha se dibuja, y ya está.
  const pieza = (una: string): Pieza => (nombre === SALIDA ? una : null);
  const esta = posicion !== null;
  const [xDelDisco, yDelDisco, zDelDisco] = discoDe(cual, hayDos);
  const cuenta = String(posicion ?? 0);
  return [
    siEsta(
      esta,
      caja(
        `abierto-${cual}`,
        pieza('archivo-abierto'),
        [COLUMNA[0], ORO, z],
        [COLUMNA[1], ALTO_DE_LA_FICHA, fondo],
        'laca',
        {
          aparte: JUNTO,
          turno: 0.5,
          impresos: entera
            ? [codigo(nombre, 1.45, [0, -1.35], 'claro'), rotulo('próximo byte', 1.1, [1.3, 0.95], 'claro')]
            : [codigo(nombre, 1.1, [1.2, 0], 'claro')],
        },
      ),
    ),
    siEsta(
      esta,
      cilindro(
        `posicion-${cual}`,
        pieza('archivo-abierto/posicion'),
        [xDelDisco, yDelDisco, zDelDisco],
        [entera ? DEL_DISCO : 2, 0.35, entera ? DEL_DISCO : 2],
        'cobre',
        { aparte: ENCIMA, turno: 0.4, impresos: [codigo(cuenta, paraQueQuepa(cuenta, 1.9, 1.4))] },
      ),
    ),
  ];
}
export const losAbiertos = ({ abierto, otro }: Estado): readonly Solido[] => [
  ...unAbierto({ cual: 'suyo', nombre: SALIDA, posicion: abierto }, otro !== null),
  ...unAbierto(
    { cual: 'otro', nombre: otro?.nombre ?? NOTAS, posicion: otro?.posicion ?? null },
    otro !== null,
  ),
];

/* ---- El archivo ---- */

const DEL_ARCHIVO = { z: 10.45, ancho: 9, fondo: 4.3, alto: 0.3 } as const;
/** Las dos quedan lejos del nombre: en el teléfono se mira desde más abajo, y las letras de la primera lo taparían. */
const LINEAS = [10.68, 11.96] as const;
/** Dónde cae cada letra en el archivo. */
export const enElArchivo = (linea: 0 | 1, letra: number): V3 => [
  COLUMNA[0] - 3.55 + letra * 1.32,
  DEL_ARCHIVO.alto,
  LINEAS[linea],
];
export function elArchivo({ archivo }: Estado): readonly Solido[] {
  const renglones = archivo?.renglones ?? [];
  const enBytes = `${String(archivo?.bytes ?? 0)} bytes`;
  // Lo crea el núcleo, y por eso sale de debajo del oro.
  const antesDeCrearlo: V3 = [COLUMNA[0], ORO, DEL_ARCHIVO.z - 3];
  return [
    siEsta(
      archivo !== null,
      caja(
        'archivo',
        'archivo',
        [COLUMNA[0], 0, DEL_ARCHIVO.z],
        [DEL_ARCHIVO.ancho, DEL_ARCHIVO.alto, DEL_ARCHIVO.fondo],
        'papel',
        {
          tono: 0.1,
          impresos: [
            codigo(SALIDA, 1.1, [-1.95, -1.58]),
            codigo(enBytes, paraQueQuepa(enBytes, 3.3, 1.1), [2.65, -1.58]),
            ...renglones.flatMap((texto, i) =>
              texto === ''
                ? []
                : [
                    codigo(texto, 1.15, [
                      -4.1 + anchoDelCodigo(texto, 1.15) / 2,
                      (LINEAS[i] ?? 0) - DEL_ARCHIVO.z,
                    ]),
                  ],
            ),
          ],
        },
      ),
      antesDeCrearlo,
    ),
    // El hueco de cada letra, para que se vea dónde va a caer la siguiente.
    siEsta(
      archivo !== null && renglones.length === 0,
      {
        ...caja('huecos-del-archivo', 'archivo', enElArchivo(0, 0), [1.16, 0.04, 1.16], 'electrodo'),
        copias: { cuantas: [5, 1, 2], paso: [1.32, 0, LINEAS[1] - LINEAS[0]] },
      },
      archivo === null ? antesDeCrearlo : undefined,
    ),
  ];
}

/** El renglón del archivo en el que caerá el próximo byte. Con dos escritos, el de debajo, que aún no existe. */
export function dondeCae(posicion: number): V3 {
  const z = { 0: LINEAS[0], 10: 12.95 }[posicion] ?? LINEAS[1];
  return [COLUMNA[0] - 4.25, DEL_ARCHIVO.alto + 0.25, z];
}

export { COLUMNA, DEL_CRISTAL, discoDe, sitioDelAbierto, VENTANA };
export const bordeDeLaTabla = ({ quien, tabla: [x, ancho] }: Plano): number =>
  quien === '6' ? x + ancho / 2 : x - ancho / 2;
export const PLANOS = { '6': PLANO_DEL_6, '7': PLANO_DEL_7 } as const;
