/** Las piezas que se pueden señalar en el simulador, con lo que valen en cada momento. */
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import {
  COLA_ALTA,
  COLAS,
  leQueda,
  leToca,
  listos,
  mayorAusencia,
  media,
  respuesta,
  retorno,
} from './maquina.ts';
import type { Estado, Suceso, Trabajo } from './maquina.ts';
import { conComa, enMs, NOMBRES, quienSigue } from './textos.ts';

const idDe = ({ nombre }: Pick<Trabajo, 'nombre'>): string => `trabajo-${nombre.toLowerCase()}`;

const porColas = ({ reglas }: Estado): boolean => reglas.politica === 'mlfq';

const nombresDeCola = (estado: Estado): readonly string[] =>
  porColas(estado) ? Array.from({ length: COLAS }, (_, lugar) => `cola-${COLA_ALTA - lugar}`) : ['cola'];

function dondeEsta(estado: Estado, { situacion, nivel }: Trabajo): string {
  switch (situacion) {
    case 'por-llegar':
      return 'llegadas';
    case 'listo':
      return porColas(estado) ? `cola-${nivel}` : 'cola';
    case 'esperando':
      return 'disco';
    case 'acabado':
      return 'terminados';
  }
}

/** Los que están en un sitio, los de las colas por orden de puesto. */
const losDe = (estado: Estado, sitio: string): readonly Trabajo[] =>
  estado.trabajos
    .filter((trabajo) => dondeEsta(estado, trabajo) === sitio)
    .sort((uno, otro) => uno.puesto - otro.puesto);

export const piezas = (estado: Estado): readonly string[] => [
  'procesador',
  ...nombresDeCola(estado),
  ...(estado.trabajos.some(({ disco }) => disco !== null) ? ['disco'] : []),
  'llegadas',
  'terminados',
  'medidas',
];

const cuantos = (numero: number): string =>
  numero === 0 ? 'vacía' : numero === 1 ? '1 trabajo' : `${numero} trabajos`;

function quienLoTuvo(estado: Estado): string {
  const tramo = estado.tramos.at(-1);
  if (tramo === undefined) return `Va a entrar ${quienSigue(estado)}`;
  return tramo.quien === null
    ? `Parado hasta el ${tramo.hasta}`
    : `Hasta el ${tramo.hasta} ha sido de ${tramo.quien}`;
}

function examinarProcesador(estado: Estado): PiezaViva {
  const { tramos, ahora, reglas } = estado;
  const sigue = leToca(estado);
  const ocupado = tramos
    .filter(({ clase }) => clase === 'corre')
    .reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);
  const provecho =
    ahora === 0
      ? 'Todavía no ha corrido nadie.'
      : `De ${enMs(ahora)}, ha estado ${enMs(ocupado)} haciendo el trabajo de alguien.`;
  return {
    id: 'procesador',
    padre: null,
    nombre: 'El procesador',
    valor: quienLoTuvo(estado),
    explicacion: `${provecho} Reparte así: ${NOMBRES[reglas.politica].toLowerCase()}.`,
    partes: [],
    relaciones:
      sigue === undefined
        ? []
        : [{ tipo: 'necesita', hacia: idDe(sigue), explicacion: 'Es el siguiente según la política.' }],
  };
}

const QUE_ES: Readonly<Record<string, string>> = {
  cola: 'Los que podrían correr ahora mismo.',
  disco: 'Los que esperan un dato. Aunque el procesador esté libre, no pueden seguir.',
  llegadas: 'Los que todavía no han llegado. El planificador no sabe que existen.',
  terminados: 'Los que ya no necesitan nada.',
};
const NOMBRE_DE: Readonly<Record<string, string>> = {
  cola: 'La cola',
  disco: 'El disco',
  llegadas: 'Por llegar',
  terminados: 'Terminados',
};

function examinarSitio(estado: Estado, id: string): PiezaViva {
  const dentro = losDe(estado, id);
  const nivel = Number(id.slice('cola-'.length));
  const deNivel = id.startsWith('cola-');
  const { cupo, cuanto } = estado.reglas;
  const explicacion = !deNivel
    ? QUE_ES[id]
    : nivel === COLA_ALTA
      ? `Aquí entran todos. Mientras haya alguien, los de abajo esperan. Quien corre ${enMs(cupo)} baja.`
      : nivel === 0
        ? `La de los trabajos largos. Se reparten el procesador en turnos de ${enMs(cuanto)} cuando no hay nadie más arriba.`
        : `Los que ya han gastado un cupo. Con otros ${enMs(cupo)} bajan otra vez.`;
  return {
    id,
    padre: null,
    nombre: deNivel ? `La cola ${nivel}` : (NOMBRE_DE[id] ?? id),
    valor: id === 'cola' || deNivel ? cuantos(dentro.length) : String(dentro.length),
    explicacion: explicacion ?? '',
    partes: dentro.map(idDe),
    relaciones: [],
  };
}

const MEDIDAS = {
  'medidas/retorno': {
    nombre: 'Tiempo de retorno',
    de: retorno,
    explicacion: 'De media, lo que pasa desde que un trabajo llega hasta que acaba.',
    sin: 'aún no ha acabado ninguno',
  },
  'medidas/respuesta': {
    nombre: 'Tiempo de respuesta',
    de: respuesta,
    explicacion: 'De media, lo que pasa desde que un trabajo llega hasta que corre por primera vez.',
    sin: 'aún no ha corrido ninguno',
  },
} as const;
const esMedida = (id: string): id is keyof typeof MEDIDAS => Object.hasOwn(MEDIDAS, id);

function examinarMedida(estado: Estado, id: keyof typeof MEDIDAS): PiezaViva {
  const { nombre, de, explicacion, sin } = MEDIDAS[id];
  const valor = media(estado, de);
  const faltan =
    valor === null || valor.de === estado.trabajos.length
      ? ''
      : ` Cuenta ${valor.de} de ${estado.trabajos.length}.`;
  return {
    id,
    padre: 'medidas',
    nombre,
    valor: valor === null ? sin : enMs(valor.valor),
    explicacion: `${explicacion}${faltan}`,
    partes: [],
    relaciones: [],
  };
}

function comoVa(estado: Estado, trabajo: Trabajo): string {
  const { situacion, dura, hecho, vuelve, llega, billetes, recuento, deCupo, nivel } = trabajo;
  if (situacion === 'por-llegar') return `Llegará en el ${llega} y necesitará ${enMs(dura)}.`;
  if (situacion === 'acabado')
    return `Llegó en el ${llega}. Tardó ${enMs(respuesta(trabajo) ?? 0)} en empezar y ${enMs(retorno(trabajo) ?? 0)} en acabar.`;
  const falta = `Le quedan ${enMs(dura - hecho)}.`;
  if (situacion === 'esperando') return `${falta} El disco le contestará en el ${vuelve}.`;
  const ausencia = mayorAusencia(estado, trabajo);
  const parado = ausencia === 0 ? '' : ` Lo más que ha estado sin correr son ${enMs(ausencia)}.`;
  switch (estado.reglas.politica) {
    case 'mlfq':
      return `${falta} Ha gastado ${enMs(deCupo)} de los ${enMs(estado.reglas.cupo)} que puede correr en la cola ${nivel}.${parado}`;
    case 'pasos':
      return `${falta} Tiene ${billetes} billetes y su recuento va por ${conComa(recuento)}.${parado}`;
    case 'loteria': {
      const total = listos(estado).reduce((suma, otro) => suma + otro.billetes, 0);
      return `${falta} Tiene ${billetes} billetes de los ${total} que entran en el sorteo.${parado}`;
    }
    case 'fifo':
    case 'sjf':
    case 'stcf':
    case 'turnos':
    case 'a-mano':
      return trabajo.disco === null
        ? `${falta}${parado}`
        : `${falta} Dentro de ${enMs(leQueda(trabajo))} tendrá que esperar al disco.${parado}`;
  }
}

function examinarTrabajo(estado: Estado, trabajo: Trabajo): PiezaViva {
  const padre = dondeEsta(estado, trabajo);
  const companeros = losDe(estado, padre);
  const delante = companeros[companeros.indexOf(trabajo) - 1];
  const enCola = trabajo.situacion === 'listo';
  const relaciones: readonly RelacionViva[] =
    enCola && delante !== undefined
      ? [{ tipo: 'espera', hacia: idDe(delante), explicacion: 'Llegó antes a esta cola.' }]
      : [];
  return {
    id: idDe(trabajo),
    padre,
    nombre: `Trabajo ${trabajo.nombre}`,
    valor: `${trabajo.hecho} de ${trabajo.dura} ms`,
    explicacion: comoVa(estado, trabajo),
    partes: [],
    relaciones,
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'procesador') return examinarProcesador(estado);
  if (id === 'medidas')
    return {
      id,
      padre: null,
      nombre: 'Las medidas',
      valor: `Van ${enMs(estado.ahora)}`,
      explicacion: 'Lo que se compara entre una política y otra.',
      partes: Object.keys(MEDIDAS),
      relaciones: [],
    };
  if (esMedida(id)) return examinarMedida(estado, id);
  if (piezas(estado).includes(id)) return examinarSitio(estado, id);
  const trabajo = estado.trabajos.find((candidato) => idDe(candidato) === id);
  return trabajo === undefined ? null : examinarTrabajo(estado, trabajo);
}

export function piezasDe(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'corre':
      return ['procesador', idDe({ nombre: suceso.quien }), 'medidas'];
    case 'llega':
    case 'vuelve':
      return [idDe({ nombre: suceso.quien })];
    case 'parado':
      return ['procesador', 'medidas'];
    case 'impulso':
      return suceso.suben.map((nombre) => idDe({ nombre }));
    case 'no-le-toca':
      return [];
  }
}
