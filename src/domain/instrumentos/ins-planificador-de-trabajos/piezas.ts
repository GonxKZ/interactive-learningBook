/** Lo que el lector puede señalar: cada hilo, cada fibra, las fibras juntas y la cola. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantasFibras, ocupadas } from './motor.ts';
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
    'se-duerme': 'dormido',
    duerme: 'dormido',
  };
  return palabras[hace];
}

/** Los que le faltan a un trabajo que espera. */
const leFaltan = (quedan: number): string => (quedan === 1 ? 'Le falta uno' : `Le faltan ${String(quedan)}`);

/** Un hilo sin fibras, con la única pila que tiene: `El hilo 3` o `La pila del hilo 3`. */
function sinFibras(estado: Estado, cual: number, nombre: string): Suya {
  const { padre } = PALABRAS[estado.configuracion.quienes];
  const espera = estado.paradas.find((una) => una.fibra === cual);
  return {
    nombre,
    valor: '',
    explicacion:
      espera === undefined
        ? 'Está despierto. Lo que va cogiendo lo hace en su pila, y no tiene otra.'
        : `Duerme con el ${padre} ${String(espera.quien)} a medias en su pila. ${
            espera.quedan === 0
              ? 'Ya no le falta ninguno, y está a punto de despertarse.'
              : `${leFaltan(espera.quedan)}, y él no los puede hacer.`
          }`,
  };
}

function hilo(estado: Estado, cual: number): Suya | null {
  const suyo = estado.hilos[cual - 1];
  if (suyo === undefined) return null;
  if (estado.configuracion.para === 'el-hilo')
    return { ...sinFibras(estado, cual, `El hilo ${String(cual)}`), valor: loQueHace(suyo.hace, estado) };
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
  if (cual > cuantasFibras(estado.configuracion)) return null;
  const parada = estado.paradas.find((una) => una.fibra === cual);
  if (estado.configuracion.para === 'el-hilo')
    return {
      ...sinFibras(estado, cual, `La pila del hilo ${String(cual)}`),
      valor: parada === undefined ? `h${String(cual)}` : String(parada.quedan),
    };
  const suHilo = estado.hilos.findIndex((uno) => uno.fibra === cual);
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
          : `${leFaltan(parada.quedan)}.`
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
  const partes = hastaN(cuantasFibras(configuracion)).map(deFibra);
  if (id === 'fibras' && configuracion.para === 'el-hilo')
    return {
      ...suelta,
      nombre: 'Hilos dormidos',
      valor: `${String(paradas.length)} de ${String(configuracion.hilos)}`,
      explicacion: `Uno dormido no hace nada hasta que acaben los que ha lanzado. Lo más que ha habido dormidos a la vez: ${String(maximo)}.`,
      partes,
    };
  if (id === 'fibras')
    return {
      ...suelta,
      nombre: 'Fibras ocupadas',
      valor: `${String(ocupadas(estado))} de ${String(configuracion.fibras)}`,
      explicacion: `De los hilos son ${String(ocupadas(estado) - paradas.length)}, y de los trabajos que esperan, ${String(paradas.length)}. Lo más que ha habido ocupadas a la vez: ${String(maximo)}.`,
      partes,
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
