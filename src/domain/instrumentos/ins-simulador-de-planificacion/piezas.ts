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
import type { Estado, Suceso, Trabajo, Tramo } from './maquina.ts';
import { conComa, enMs, NOMBRES, porQueEsSuyo, quienSigue } from './textos.ts';

export const idDe = ({ nombre }: Pick<Trabajo, 'nombre'>): string => `trabajo-${nombre.toLowerCase()}`;
/** Un trozo se llama por cuándo empieza, que no cambia aunque siga creciendo. */
export const idDeTramo = ({ desde }: Pick<Tramo, 'desde'>): string => `procesador/desde-${String(desde)}`;
export const idDeCuenta = ({ nombre }: Pick<Trabajo, 'nombre'>): string =>
  `medidas/de-${nombre.toLowerCase()}`;

/** Un trozo de tiempo que se puede señalar. Lo que cuesta un cambio va con el trozo que empieza después. */
export type Trozo = Tramo & { readonly clase: Exclude<Tramo['clase'], 'cambia'> };
export const trozosDe = ({ tramos }: Pick<Estado, 'tramos'>): readonly Trozo[] =>
  tramos.filter((tramo): tramo is Trozo => tramo.clase !== 'cambia');

export const porColas = ({ reglas }: Pick<Estado, 'reglas'>): boolean => reglas.politica === 'mlfq';

export const nombresDeCola = (estado: Estado): readonly string[] =>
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
export const losDe = (estado: Estado, sitio: string): readonly Trabajo[] =>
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
    partes: trozosDe(estado).map(idDeTramo),
    relaciones:
      sigue === undefined
        ? []
        : [{ tipo: 'necesita', hacia: idDe(sigue), explicacion: 'Es el siguiente según la política.' }],
  };
}

/** Lo que se fue en cambiar a uno por este, si costó algo. */
function loQueCostoCambiar({ tramos }: Estado, tramo: Trozo): string {
  const lugar = tramos.indexOf(tramo);
  const cambio = tramos[lugar - 1];
  if (cambio?.clase !== 'cambia') return '';
  return ` Cambiar ${tramos[lugar - 2]?.quien ?? 'otro'} por ${tramo.quien ?? 'otro'} costó ${enMs(cambio.hasta - cambio.desde)}.`;
}

function porQueEsAsi(estado: Estado, tramo: Trozo): string {
  const { clase, quien, hasta } = tramo;
  switch (clase) {
    case 'corre':
      return `${porQueEsSuyo(estado.reglas.politica, quien ?? '', tramo)}${loQueCostoCambiar(estado, tramo)}`;
    case 'retiene':
      return `${quien ?? ''} espera al disco y no suelta el procesador, así que no puede correr nadie.`;
    case 'parado':
      return `No hubo nadie en la cola hasta el ${String(hasta)}.`;
  }
}

const NOMBRE_DE_TRAMO: Readonly<Record<Trozo['clase'], (quien: string) => string>> = {
  corre: (quien) => `Corre ${quien}`,
  retiene: (quien) => `${quien} no lo suelta`,
  parado: () => 'Parado',
};

function examinarTramo(estado: Estado, tramo: Trozo): PiezaViva {
  const { clase, quien, desde, hasta, elecciones = [] } = tramo;
  const rivales = [
    ...new Set(elecciones.flatMap(({ candidatos }) => candidatos.map(({ nombre }) => nombre))),
  ].filter((nombre) => nombre !== quien);
  return {
    id: idDeTramo(tramo),
    padre: 'procesador',
    nombre: NOMBRE_DE_TRAMO[clase](quien ?? ''),
    valor: `del ${String(desde)} al ${String(hasta)}`,
    explicacion: porQueEsAsi(estado, tramo),
    partes: [],
    relaciones: [
      ...(quien === null
        ? []
        : [
            {
              tipo: 'posee' as const,
              hacia: idDe({ nombre: quien }),
              explicacion: 'Era quien tenía el procesador.',
            },
          ]),
      ...rivales.map((nombre) => ({
        tipo: 'compite' as const,
        hacia: idDe({ nombre }),
        explicacion: 'También podía correr, y se quedó esperando.',
      })),
    ],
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

/** Lo que ha tardado un trabajo, y qué parte de ese tiempo estaba trabajando. */
function examinarCuenta({ ahora }: Estado, trabajo: Trabajo): PiezaViva {
  const { nombre, llega, hecho, acabo, empezo } = trabajo;
  const lleva = (acabo ?? ahora) - llega;
  const comun = { id: idDeCuenta(trabajo), padre: 'medidas', nombre: `Lo que tarda ${nombre}`, partes: [] };
  const relaciones: readonly RelacionViva[] = [
    { tipo: 'describe', hacia: idDe(trabajo), explicacion: 'Cuenta desde que llega.' },
  ];
  if (lleva <= 0)
    return {
      ...comun,
      valor: 'nada todavía',
      explicacion: `Se empieza a contar cuando llega, en el ${String(llega)}.`,
      relaciones,
    };
  const primera =
    empezo === null
      ? 'Todavía no ha corrido.'
      : empezo === llega
        ? 'Empezó en cuanto llegó.'
        : `Esperó ${enMs(empezo - llega)} a correr por primera vez.`;
  return {
    ...comun,
    valor: acabo === null ? `van ${enMs(lleva)}` : enMs(lleva),
    explicacion:
      hecho === lleva
        ? 'No ha esperado nunca: desde que llegó no ha dejado de correr.'
        : `${primera} De ${enMs(lleva)}, ha trabajado ${enMs(hecho)}. Lo demás ha sido esperar.`,
    relaciones,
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
      partes: [...Object.keys(MEDIDAS), ...estado.trabajos.map(idDeCuenta)],
      relaciones: [],
    };
  if (esMedida(id)) return examinarMedida(estado, id);
  if (piezas(estado).includes(id)) return examinarSitio(estado, id);
  const tramo = trozosDe(estado).find((candidato) => idDeTramo(candidato) === id);
  if (tramo !== undefined) return examinarTramo(estado, tramo);
  const cuenta = estado.trabajos.find((candidato) => idDeCuenta(candidato) === id);
  if (cuenta !== undefined) return examinarCuenta(estado, cuenta);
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
