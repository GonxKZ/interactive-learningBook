/** Lo que se puede señalar: la pantalla, el nivel, las teselas, cada casilla de la memoria y las cuentas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { corridaDe, enBytes, primeraDe } from './motor.ts';
import type { Estado } from './motor.ts';
import { FILAS, GUARDADAS, LADO, LARGO, NOMBRES, VISTAS } from './nivel.ts';

export const RAICES: readonly IdPieza[] = [
  'pantalla',
  'teselas',
  'nivel',
  'memoria',
  'registro',
  'ultimos',
  'bytes',
];

const SUELTA = { padre: null, partes: [], relaciones: [] } as const;

const plural = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;

/** Las columnas de la memoria: con números hay una más, la que está tapada. */
export const columnasDe = ({ manera }: Pick<Estado, 'manera'>): number =>
  manera === 'numeros' ? GUARDADAS : VISTAS;

function laTesela({ casillas, dibujos, manera }: Estado, tesela: number): PiezaViva | null {
  const nombre = NOMBRES[tesela];
  if (nombre === undefined) return null;
  const cuantas = casillas.filter((una) => una === tesela).length;
  return {
    ...SUELTA,
    id: `teselas/${tesela}`,
    padre: 'teselas',
    nombre: `Tesela ${tesela}`,
    valor: `${nombre}, ${dibujos[tesela] === 1 ? 'el otro dibujo' : 'su primer dibujo'}`,
    explicacion: `Son ${LADO} bytes, uno por línea y un bit por punto. ${
      manera === 'numeros'
        ? `${plural(cuantas, 'casilla guarda', 'casillas guardan')} su número.`
        : 'El programa la copia punto a punto en cada sitio donde se vea.'
    }`,
    relaciones: [
      { tipo: 'alimenta', hacia: 'pantalla', explicacion: 'De aquí salen los puntos que se ven.' },
    ],
  };
}

function laCasilla(estado: Estado, fila: number, columna: number): PiezaViva | null {
  if (columna >= columnasDe(estado)) return null;
  const comun = {
    ...SUELTA,
    id: `memoria/${fila}-${columna}`,
    padre: 'memoria',
    nombre: `Casilla ${columna} de la fila ${fila}`,
  };
  const en = fila * GUARDADAS + columna;
  const numero = estado.casillas[en] ?? 0;
  const corrida = corridaDe(estado);
  if (estado.manera === 'puntos') {
    const suyas = corrida === 0 ? [numero] : [numero, estado.casillas[en + 1] ?? 0];
    const cuales = [...new Set(suyas)].map((una) => NOMBRES[una] ?? '');
    return {
      ...comun,
      valor: `${LADO} bytes, ${cuales.join(' y ')}`,
      explicacion: 'Aquí están los puntos ya dibujados. De qué tesela han salido no lo apunta nadie.',
      relaciones: [{ tipo: 'alimenta', hacia: 'pantalla', explicacion: 'Se manda tal cual.' }],
    };
  }
  return {
    ...comun,
    valor: `un ${numero}, ${NOMBRES[numero] ?? ''}`,
    explicacion:
      columna < VISTAS
        ? 'Es un byte. El circuito de vídeo busca el dibujo de esa tesela cada vez que manda la imagen.'
        : corrida === 0
          ? 'Está tapada. Irá asomando por la derecha según se corra la imagen.'
          : `Es la columna que entra. Ya ${corrida === 1 ? 'asoma 1 punto' : `asoman ${corrida} puntos`}.`,
    relaciones: [
      { tipo: 'apunta', hacia: `teselas/${numero}`, explicacion: 'Su byte es el número de esa tesela.' },
    ],
  };
}

function laMemoria(estado: Estado): PiezaViva {
  const columnas = columnasDe(estado);
  const suyos = FILAS * columnas;
  return {
    ...SUELTA,
    id: 'memoria',
    nombre: 'La memoria de la pantalla',
    ingles: 'screen memory',
    valor: estado.manera === 'numeros' ? `${suyos} números` : `${suyos * LADO} bytes de puntos`,
    explicacion:
      estado.manera === 'numeros'
        ? `Hay ${FILAS} filas de ${GUARDADAS} casillas, a un byte cada una. Se ven ${VISTAS}, y la última está tapada para lo que va a entrar.`
        : `Son ${FILAS} filas de ${VISTAS} trozos, y cada uno lleva ${LADO} bytes. Si la imagen se mueve un punto, cambian todos.`,
    partes: Array.from(
      { length: suyos },
      (_, lugar) => `memoria/${Math.floor(lugar / columnas)}-${lugar % columnas}`,
    ),
    relaciones: [{ tipo: 'alimenta', hacia: 'pantalla', explicacion: 'De aquí se lee la imagen.' }],
  };
}

function laPantalla(estado: Estado): PiezaViva {
  const corrida = corridaDe(estado);
  return {
    ...SUELTA,
    id: 'pantalla',
    nombre: 'La pantalla',
    valor: `desde la casilla ${primeraDe(estado)}${corrida === 0 ? '' : ` y ${plural(corrida, 'punto', 'puntos')}`}`,
    explicacion: `Son ${VISTAS} × ${FILAS} casillas de ${LADO} × ${LADO} puntos. Eso es lo que hay en su borde izquierdo, contado desde el principio del nivel.`,
  };
}

const CASILLAS_DEL_NIVEL = FILAS * LARGO;
const DE_LAS_TESELAS = NOMBRES.length * LADO;

function elRegistro(estado: Estado): PiezaViva {
  const usado = estado.manera === 'numeros';
  return {
    ...SUELTA,
    id: 'registro',
    nombre: 'El registro que corre la imagen',
    valor: usado ? plural(corridaDe(estado), 'punto', 'puntos') : 'sin usar',
    explicacion: usado
      ? 'Tiene tres bits, así que llega a 7. Para seguir hay que mover los números una casilla y volver a empezar.'
      : 'Con todos los puntos dibujados otra vez en su sitio no hace falta.',
    relaciones: usado
      ? [{ tipo: 'transforma', hacia: 'pantalla', explicacion: 'La corre entera sin tocar la memoria.' }]
      : [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const tesela = /^teselas\/([0-3])$/u.exec(id)?.[1];
  if (tesela !== undefined) return laTesela(estado, Number(tesela));
  const casilla = /^memoria\/([0-2])-([0-6])$/u.exec(id);
  if (casilla !== null) return laCasilla(estado, Number(casilla[1]), Number(casilla[2]));
  switch (id) {
    case 'pantalla':
      return laPantalla(estado);
    case 'memoria':
      return laMemoria(estado);
    case 'registro':
      return elRegistro(estado);
    case 'teselas':
      return {
        ...SUELTA,
        id,
        nombre: 'Las teselas',
        ingles: 'tiles',
        valor: `${NOMBRES.length}, de ${LADO} × ${LADO} puntos`,
        explicacion: `Entre las cuatro son ${DE_LAS_TESELAS} bytes.`,
        partes: NOMBRES.map((_, una) => `teselas/${una}`),
      };
    case 'nivel':
      return {
        ...SUELTA,
        id,
        nombre: 'El nivel',
        ingles: 'tile map',
        valor: `${CASILLAS_DEL_NIVEL} números`,
        explicacion: `Mide ${LARGO} × ${FILAS} casillas. Con las teselas son ${CASILLAS_DEL_NIVEL + DE_LAS_TESELAS} bytes, y dibujado entero serían ${CASILLAS_DEL_NIVEL * LADO}.`,
        relaciones: [
          {
            tipo: 'alimenta',
            hacia: 'memoria',
            explicacion: 'De aquí sale la columna que entra por la derecha.',
          },
        ],
      };
    case 'ultimos':
      return {
        ...SUELTA,
        id,
        nombre: 'Escrito la última vez',
        valor: enBytes(estado.ultimos),
        explicacion: 'Lo que ha costado el último cambio, sea una imagen nueva o algo que hayas tocado tú.',
      };
    case 'bytes':
      return {
        ...SUELTA,
        id,
        nombre: 'Escrito en total',
        valor: enBytes(estado.bytes),
        explicacion: `Desde el principio, en ${plural(estado.imagenes, 'imagen', 'imágenes')}.`,
      };
    default:
      return null;
  }
}

export const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
