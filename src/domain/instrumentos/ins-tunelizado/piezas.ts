/** Lo que se puede señalar: lo que vuela, la pared, cada mirada, lo que se queda sin mirar y las cien salidas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cifra, COMO_AVANZA, medida, NOMBRES, PASOS_POR_SEGUNDO, velocidadDe } from './palabras.ts';
import { dondeVa, nombreDeCara } from './relato.ts';
import { haAcabado, pasoDe } from './simulacion.ts';
import type { Estado } from './simulacion.ts';
import {
  cuantasAtraviesan,
  desdeCadaSitio,
  estaPegado,
  huecoDelante,
  mirar,
  SALIDAS,
  sinMirar,
} from './trayecto.ts';
import type { Configuracion } from './trayecto.ts';

export interface SinMirar {
  readonly id: IdPieza;
  readonly mirada: number;
  readonly desde: number;
  readonly hasta: number;
}

/** Los trozos por los que ha pasado sin que se le mirase en ellos. */
export const huecosSinMirar = ({ configuracion, miradas }: Estado): readonly SinMirar[] =>
  miradas.flatMap((x, mirada) => {
    const antes = miradas[mirada - 1];
    if (antes === undefined || sinMirar(configuracion, x - antes) === 0) return [];
    const { radio } = configuracion;
    return [{ id: `sin-mirar/${mirada}`, mirada, desde: antes + radio, hasta: x - radio }];
  });

export const piezas = (estado: Estado): readonly IdPieza[] => [
  'cuerpo',
  'pared',
  'miradas',
  ...huecosSinMirar(estado).map(({ id }) => id),
  'salidas',
];

const conMayuscula = (texto: string): string => texto.slice(0, 1).toUpperCase() + texto.slice(1);

/** Qué se vio al mirar en un sitio, en pocas palabras. */
function vistoEn(configuracion: Configuracion, x: number): string {
  const { alOtroLado, pared, deLaPared } = NOMBRES[configuracion.pared];
  if (estaPegado(configuracion, x)) return `apoyada en ${pared}`;
  const encuentro = mirar(configuracion, x);
  switch (encuentro.tipo) {
    case 'cara':
      return `toca ${nombreDeCara(encuentro.cual)}`;
    case 'dentro':
      return `metida en ${pared}`;
    case 'pasado':
      return alOtroLado;
    case 'nada': {
      const hueco = huecoDelante(configuracion, x);
      return hueco < 0 ? 'entre las dos caras' : `a ${medida(configuracion, hueco)} ${deLaPared}`;
    }
  }
}

function dondeEsta({ configuracion, x, fase }: Estado): string {
  const { alOtroLado, delante } = NOMBRES[configuracion.pared];
  if (fase.tipo === 'al-otro-lado') return alOtroLado;
  if (fase.tipo === 'parado' && fase.cara === null && configuracion.remedio !== 'especulativo')
    return delante;
  return vistoEn(configuracion, x);
}

function tamano(configuracion: Configuracion): string {
  const { avance, radio, remedio, pared } = configuracion;
  const recorre =
    pared === 'maciza'
      ? `Va a ${velocidadDe(configuracion)} metros por segundo, y en un paso de 1/${PASOS_POR_SEGUNDO} de segundo recorre ${medida(configuracion, avance)}.`
      : `En cada paso recorre ${medida(configuracion, avance)}.`;
  return `Mide ${medida(configuracion, 2 * radio)} de ancho. ${recorre} ${COMO_AVANZA[remedio]}`;
}

type Hallada = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> &
  Partial<Pick<PiezaViva, 'padre' | 'partes' | 'relaciones' | 'cifras'>>;

function pared({ configuracion }: Estado): Hallada {
  const { grosor, pared: tipo } = configuracion;
  return {
    nombre: conMayuscula(NOMBRES[tipo].pared),
    valor: `${medida(configuracion, grosor)} de grosor`,
    explicacion:
      tipo === 'maciza'
        ? 'Si la pelota aparece dentro, se la saca por el lado que esté más cerca. Nadie recuerda por dónde entró.'
        : 'En el mapa son dos líneas, una por cada cara. Lo que hay entre ellas no lo comprueba nadie.',
    partes: tipo === 'maciza' ? [] : ['pared/1', 'pared/2'],
  };
}

function cara({ configuracion, fase }: Estado, cual: 1 | 2): Hallada {
  return {
    padre: 'pared',
    nombre: conMayuscula(nombreDeCara(cual)),
    valor: fase.tipo === 'parado' && fase.cara === cual ? 'tocada' : 'sin tocar',
    explicacion: `Se da por tocada si al mirar tiene el centro de la bola a menos de ${medida(configuracion, configuracion.radio)}.`,
  };
}

function mirada({ configuracion, miradas }: Estado, cual: number): Hallada | null {
  const x = miradas[cual];
  if (x === undefined) return null;
  const antes = miradas[cual - 1];
  const base = { padre: 'miradas', valor: vistoEn(configuracion, x) };
  if (antes === undefined)
    return {
      ...base,
      nombre: 'La salida',
      explicacion: `${NOMBRES[configuracion.pared].cuerpo} sale de aquí. ${dondeVa(configuracion, x)}`,
    };
  return {
    ...base,
    nombre: `Mirada ${cual}`,
    explicacion: `Es del paso ${pasoDe(configuracion, cual)}. Ha avanzado ${medida(configuracion, x - antes)} desde la anterior.`,
    relaciones: [
      { tipo: 'necesita', hacia: `mirada/${cual - 1}`, explicacion: 'Sale de donde estaba en la anterior.' },
    ],
  };
}

function sinMirarEn(estado: Estado, id: IdPieza): Hallada | null {
  const { configuracion } = estado;
  const hueco = huecosSinMirar(estado).find((uno) => uno.id === id);
  if (hueco === undefined) return null;
  const { desde, hasta } = hueco;
  const { cuerpo, pared: nombre } = NOMBRES[configuracion.pared];
  const dentro = (lugar: number): boolean => lugar >= desde && lugar <= hasta;
  const caras = [dentro(0), dentro(configuracion.grosor)].filter(Boolean).length;
  const queHay =
    configuracion.pared === 'maciza'
      ? caras === 2 && ` Aquí cabe entero ${nombre}.`
      : caras > 0 && ` Aquí ha caído ${caras === 2 ? 'la pared entera' : 'una de sus dos caras'}.`;
  return {
    nombre: 'Sin mirar',
    valor: medida(configuracion, hasta - desde),
    explicacion: `${cuerpo} ha pasado por aquí entre dos miradas, y no lo tocaba en ninguna.${queHay === false ? '' : queHay}`,
  };
}

function salidas(estado: Estado): Hallada {
  const { configuracion } = estado;
  const { alOtroLado } = NOMBRES[configuracion.pared];
  const nombre = 'Las cien salidas';
  const cual = configuracion.salida + 1;
  // Contarlas antes sería contar cómo acaba.
  if (!haAcabado(estado))
    return {
      nombre,
      valor: `sale de la ${cual}`,
      explicacion:
        'Son cien sitios seguidos, repartidos en lo que recorre en un paso. Cuando acabe esta historia se repite desde todos.',
    };
  const pasan = cuantasAtraviesan(configuracion);
  const esta = desdeCadaSitio(configuracion)[configuracion.salida] === true;
  return {
    nombre,
    valor: pasan === 1 ? `1 de ${SALIDAS} atraviesa` : `${pasan} de ${SALIDAS} atraviesan`,
    explicacion: `Se ha repetido desde cien sitios seguidos, repartidos en lo que recorre en un paso. Esta historia sale de la ${cual}, y acaba ${esta ? alOtroLado : 'parada'}.`,
  };
}

function hallar(estado: Estado, id: IdPieza): Hallada | null {
  const { configuracion, miradas } = estado;
  switch (id) {
    case 'cuerpo':
      return {
        nombre: configuracion.pared === 'maciza' ? 'La pelota' : 'La bola de fuego',
        valor: dondeEsta(estado),
        explicacion: tamano(configuracion),
      };
    case 'pared':
      return pared(estado);
    case 'pared/1':
    case 'pared/2':
      return configuracion.pared === 'maciza' ? null : cara(estado, id === 'pared/1' ? 1 : 2);
    case 'miradas': {
      const cuantas = miradas.length - 1;
      return {
        nombre: 'Las miradas',
        valor: cuantas === 1 ? '1 vez' : `${cifra(cuantas)} veces`,
        explicacion:
          'Son los sitios en los que se comprueba si toca algo. De lo que pasa entre dos no se entera nadie.',
        partes: miradas.map((_, cual) => `mirada/${cual}`),
      };
    }
    case 'salidas':
      return salidas(estado);
  }
  const cual = miradas.findIndex((_, una) => id === `mirada/${una}`);
  return cual === -1 ? sinMirarEn(estado, id) : mirada(estado, cual);
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const hallada = hallar(estado, id);
  return hallada === null ? null : { padre: null, partes: [], relaciones: [], ...hallada, id };
}
