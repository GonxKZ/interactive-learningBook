/** Lo que se puede tocar: la pila de un hilo, el montón y la memoria de la tarjeta. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Estado } from './instrumento.ts';
import {
  HILOS_A_LA_VEZ,
  MEMORIA,
  apartadoPara,
  cuantos,
  marcosQueCaben,
  memoria,
  porQueNoCabe,
} from './medidas.ts';

type Datos = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> &
  Partial<Pick<PiezaViva, 'relaciones' | 'termino'>>;

const kernelsDe = ({ kernels }: Estado): readonly string[] =>
  kernels.map((_, lugar) => `monton/kernel-${lugar + 1}`);

/** Qué hay dentro de cada pieza de primer nivel. */
const partesDe = (estado: Estado): Readonly<Record<string, readonly string[]>> =>
  estado.con.que === 'pila'
    ? {
        hilo: ['hilo/marcos', 'hilo/hueco', ...(estado.final === 'fuera-de-la-pila' ? ['hilo/no-cabe'] : [])],
        tarjeta: ['tarjeta/pilas', 'tarjeta/libre'],
      }
    : { monton: ['monton/hueco', ...kernelsDe(estado)], tarjeta: ['tarjeta/monton', 'tarjeta/libre'] };

export const piezas = (estado: Estado): readonly string[] => Object.keys(partesDe(estado));

/** Lo que tiene apartado la tarjeta, por la pila o por el montón. */
export const apartado = ({ con, apartada }: Estado): number =>
  con.que === 'monton' ? con.monton : apartada ? apartadoPara(con.pila) : 0;

const HAY = numeroEscrito(HILOS_A_LA_VEZ);

function deLaPila(estado: Estado, id: string): Datos | null {
  const { con, dentro, final } = estado;
  switch (id) {
    case 'hilo':
      return {
        nombre: 'Pila de un hilo',
        valor: memoria(con.pila),
        explicacion: `Cada hilo tiene la suya, y todas miden lo mismo. La función tiene que bajar ${cuantos(con.niveles, 'nivel', 'niveles')}.`,
        termino: 'pila',
      };
    case 'hilo/marcos':
      return {
        nombre: 'Marcos',
        valor: `${numeroEscrito(dentro)} × ${memoria(con.marco)}`,
        explicacion: `Un marco por cada llamada que no ha terminado. Ocupan ${memoria(dentro * con.marco)}.`,
      };
    case 'hilo/hueco':
      return {
        nombre: 'Sin usar',
        valor: memoria(con.pila - dentro * con.marco),
        explicacion: `Sin llenar la pila caben ${cuantos(marcosQueCaben(con.pila, con.marco), 'marco', 'marcos')} de este tamaño.`,
      };
    case 'hilo/no-cabe':
      return final === 'fuera-de-la-pila'
        ? {
            nombre: 'No cabe',
            valor: `el ${numeroEscrito(dentro + 1)}`,
            explicacion: `${porQueNoCabe(con)} El kernel se para, y el mensaje no dice que haya sido por eso.`,
          }
        : null;
    case 'tarjeta/pilas':
      return {
        nombre: 'Pilas',
        valor: memoria(apartado(estado)),
        explicacion:
          final === 'no-hay-tarjeta'
            ? `Harían falta ${memoria(apartadoPara(con.pila))}, más de lo que tiene la tarjeta, y no se aparta nada.`
            : `Una para cada uno de los ${HAY} hilos que caben a la vez, se lancen o no.`,
        relaciones: [{ tipo: 'posee', hacia: 'hilo', explicacion: `Hay ${HAY} como esta.` }],
      };
    default:
      return null;
  }
}

/** Cuántos hilos de un kernel han encontrado sitio, y si falta alguno, por qué. */
function comoLeHaIdo({ con, kernels }: Estado, lugar: number): string {
  const { conSitio, sinNada } = kernels[lugar] ?? { conSitio: 0, sinNada: 0 };
  const deAntes = con.suelta ? 0 : kernels.slice(0, lugar).reduce((suma, otro) => suma + otro.conSitio, 0);
  const porQue =
    deAntes > 0
      ? 'lo que pidieron los kernels de antes sigue ocupado'
      : `entre todos piden ${memoria(con.hilos * con.pide)}, y el montón mide ${memoria(con.monton)}`;
  if (conSitio === 0) return `Ninguno de sus hilos ha encontrado sitio, porque ${porQue}.`;
  const despues = con.suelta
    ? 'La han soltado antes de acabar.'
    : 'El kernel ha acabado, y lo que pidió sigue ocupado.';
  return sinNada === 0
    ? `Han recibido memoria sus ${numeroEscrito(con.hilos)} hilos. ${despues}`
    : `Han recibido memoria ${numeroEscrito(conSitio)} de sus ${numeroEscrito(con.hilos)} hilos. Los demás no, porque ${porQue}. ${despues}`;
}

function delMonton(estado: Estado, id: string): Datos | null {
  const { con, kernels, ocupado } = estado;
  if (id === 'monton')
    return {
      nombre: 'Montón',
      valor: memoria(con.monton),
      explicacion: `Es uno para todos los hilos. Cada kernel lanza ${numeroEscrito(con.hilos)} y cada hilo pide ${memoria(con.pide)}. Aquí se reparte entero, y en la tarjeta no se aprovecha todo.`,
      termino: 'monton-del-dispositivo',
    };
  if (id === 'monton/hueco')
    return {
      nombre: 'Sin usar',
      valor: memoria(con.monton - ocupado),
      explicacion: 'Lo que puede pedir el kernel siguiente.',
    };
  if (id === 'tarjeta/monton')
    return {
      nombre: 'Montón',
      valor: memoria(con.monton),
      explicacion: 'Se aparta al cargar el programa y ya no cambia de tamaño.',
      relaciones: [
        { tipo: 'equivale', hacia: 'monton', explicacion: 'Es el mismo, a la escala de la tarjeta.' },
      ],
    };
  const numero = Number(/^monton\/kernel-(\d+)$/u.exec(id)?.[1]);
  const suyo = kernels[numero - 1];
  if (suyo === undefined) return null;
  return {
    nombre: `Kernel ${numero}`,
    valor:
      suyo.sinNada === 0
        ? 'todos'
        : suyo.conSitio === 0
          ? 'ninguno'
          : `${numeroEscrito(suyo.conSitio)} hilos`,
    explicacion: comoLeHaIdo(estado, numero - 1),
  };
}

function deLaTarjeta(estado: Estado, id: string): Datos | null {
  if (id === 'tarjeta')
    return {
      nombre: 'Memoria de la tarjeta',
      valor: memoria(MEMORIA),
      explicacion: 'Aquí tienen que caber también los datos del programa.',
    };
  if (id === 'tarjeta/libre')
    return {
      nombre: 'Libre',
      valor: memoria(MEMORIA - apartado(estado)),
      explicacion: 'Para los datos y para todo lo demás.',
    };
  return null;
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const partes = partesDe(estado);
  const existe = id in partes || Object.values(partes).some((suyas) => suyas.includes(id));
  const datos = existe
    ? (deLaTarjeta(estado, id) ?? (estado.con.que === 'pila' ? deLaPila(estado, id) : delMonton(estado, id)))
    : null;
  if (datos === null) return null;
  const barra = id.indexOf('/');
  return {
    relaciones: [],
    ...datos,
    id,
    padre: barra < 0 ? null : id.slice(0, barra),
    partes: partes[id] ?? [],
  };
}
