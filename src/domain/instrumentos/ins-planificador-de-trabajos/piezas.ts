/** Lo que el lector puede señalar: cada hilo, cada fibra, las fibras juntas y la cola. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { ocupadas } from './motor.ts';
import type { Estado, Hecho } from './motor.ts';
import { enLaCola, PALABRAS } from './relato.ts';

const hastaN = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, cual) => cual + 1);
const deFibra = (cual: number): IdPieza => `fibra/${String(cual)}`;

export const piezas = ({ configuracion: { hilos } }: Estado): readonly IdPieza[] => [
  ...hastaN(hilos).map((cual) => `hilo/${String(cual)}`),
  'fibras',
  'cola',
];

type Suya = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'>;

/** Lo que ha hecho un hilo, en una o dos palabras. */
export function loQueHace(hace: Hecho, { configuracion }: Estado): string {
  const { padre, hijo } = PALABRAS[configuracion.quienes];
  const palabras: Readonly<Record<Hecho, string>> = {
    nada: 'nada',
    'lanza-todo': 'lanza y espera',
    lanza: `un ${padre}`,
    hijo: `un ${hijo}`,
    sigue: `acaba un ${padre}`,
    'acaba-todo': 'acaba',
    'sin-fibra': 'sin fibra',
  };
  return palabras[hace];
}

function hilo(estado: Estado, cual: number): Suya | null {
  const suyo = estado.hilos[cual - 1];
  if (suyo === undefined) return null;
  return {
    nombre: `El hilo ${String(cual)}`,
    valor: loQueHace(suyo.hace, estado),
    explicacion:
      suyo.fibra === null
        ? 'No le ha tocado ninguna fibra, así que no puede hacer nada aunque haya trabajos.'
        : `Ahora tiene la fibra ${String(suyo.fibra)}.${suyo.hace === 'sin-fibra' ? ' Necesita otra para poder esperar.' : ''}`,
  };
}

function fibra(estado: Estado, cual: number): Suya | null {
  if (cual > estado.configuracion.fibras) return null;
  const suHilo = estado.hilos.findIndex((uno) => uno.fibra === cual);
  const parada = estado.paradas.find((una) => una.fibra === cual);
  const { padre } = PALABRAS[estado.configuracion.quienes];
  const nombre = `La fibra ${String(cual)}`;
  if (suHilo !== -1)
    return {
      nombre,
      valor: `h${String(suHilo + 1)}`,
      explicacion: `La tiene el hilo ${String(suHilo + 1)}, y en su pila hace lo que va cogiendo.`,
    };
  if (parada !== undefined)
    return {
      nombre,
      valor: String(parada.quedan),
      explicacion: `Está parada, con ${parada.quien === 0 ? 'el que los lanzó a todos' : `el ${padre} ${String(parada.quien)}`} a medias en su pila. ${
        parada.quedan === 0
          ? 'Ya no le falta nadie, y seguirá en cuanto la vea un hilo.'
          : parada.quedan === 1
            ? 'Le falta uno.'
            : `Le faltan ${String(parada.quedan)}.`
      }`,
    };
  return {
    nombre,
    valor: 'libre',
    explicacion: 'No la tiene nadie. La cogerá el próximo hilo que tenga que esperar.',
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { configuracion, paradas, maximo } = estado;
  const suelta = { id, padre: null, partes: [], relaciones: [] } as const;
  if (id === 'fibras')
    return {
      ...suelta,
      nombre: 'Fibras ocupadas',
      valor: `${String(ocupadas(estado))} de ${String(configuracion.fibras)}`,
      explicacion: `De los hilos son ${String(ocupadas(estado) - paradas.length)}, y de los trabajos que esperan, ${String(paradas.length)}. Lo más que ha habido ocupadas a la vez: ${String(maximo)}.`,
      partes: hastaN(configuracion.fibras).map(deFibra),
    };
  if (id === 'cola')
    return {
      ...suelta,
      nombre: 'En la cola',
      valor: enLaCola(estado),
      explicacion: 'Se cogen por orden. Lo que se acaba de lanzar se pone al final.',
    };
  const [, clase, cual] = /^(hilo|fibra)\/([1-9]\d?)$/u.exec(id) ?? [];
  const ficha =
    clase === 'hilo' ? hilo(estado, Number(cual)) : clase === 'fibra' ? fibra(estado, Number(cual)) : null;
  return ficha === null ? null : { ...suelta, ...ficha, padre: clase === 'fibra' ? 'fibras' : null };
}
