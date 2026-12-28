/**
 * Un planificador voraz reparte las tareas de un grafo entre P trabajadores. En cada turno hace P de las que están
 * listas, las que sean, y si hay menos las hace todas. Cada paso de la simulación es una tarea que se da a alguien, y
 * el turno se cierra solo cuando ya no queda nadie libre o nada listo.
 */
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  FichaDeMesa,
  Final,
  Mesa,
  Motor,
  PiezaViva,
  RelacionViva,
} from '#dominio/laboratorios/nucleo/motor.ts';
import { cadenaMasLarga, medidasDe, tareasDe } from './grafos.ts';
import type { NombreDeGrafo, Tarea } from './grafos.ts';

export interface Configuracion {
  readonly grafo: NombreDeGrafo;
  readonly trabajadores: number;
}

export interface Estado {
  readonly grafo: NombreDeGrafo;
  readonly trabajadores: number;
  /** Las tareas de cada turno cerrado, por trabajador. */
  readonly turnos: readonly (readonly number[])[];
  /** Las que se han dado ya en el turno que está abierto. */
  readonly abierto: readonly number[];
}

export interface Accion {
  readonly tarea: number;
}

type Suceso =
  | {
      readonly tipo: 'toma';
      readonly tarea: number;
      readonly trabajador: number;
      readonly turno: number;
      readonly piezas: readonly string[];
    }
  | {
      readonly tipo: 'cierra';
      readonly turno: number;
      readonly hechas: number;
      readonly trabajadores: number;
      /** Cuánto mide la cadena más larga de lo que queda, antes y después. */
      readonly cadenaAntes: number;
      readonly cadena: number;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'espera'; readonly tarea: number; readonly aCuantas: number }
  | { readonly tipo: 'ya-dada'; readonly tarea: number }
  | { readonly tipo: 'no-existe'; readonly tarea: number };

type MesaVoraz = Mesa<Configuracion, Estado, Accion, Suceso>;
type Escena = MesaVoraz['escenarios'][number];

export const MAXIMO_DE_TRABAJADORES = 8;

const iniciar = ({ grafo, trabajadores }: Configuracion): Estado => ({
  grafo,
  trabajadores: Math.min(MAXIMO_DE_TRABAJADORES, Math.max(1, Math.trunc(trabajadores) || 1)),
  turnos: [],
  abierto: [],
});

export type Situacion = 'hecha' | 'en-marcha' | 'lista' | 'espera';

/** Lo que se deduce de un estado y hace falta muchas veces: cómo está cada tarea y qué cadena queda. */
interface Deducido {
  readonly hechas: ReadonlySet<number>;
  readonly cadena: readonly number[];
}

const deducidos = new WeakMap<Estado, Deducido>();

function deducir(estado: Estado): Deducido {
  const sabido = deducidos.get(estado);
  if (sabido !== undefined) return sabido;
  const hechas = new Set(estado.turnos.flat());
  const deducido = {
    hechas,
    cadena: cadenaMasLarga(tareasDe(estado.grafo), (numero) => !hechas.has(numero)),
  };
  deducidos.set(estado, deducido);
  return deducido;
}

/** Las que están hechas, que son las de los turnos cerrados. */
export const hechasDe = (estado: Estado): ReadonlySet<number> => deducir(estado).hechas;

/** La cadena más larga de lo que no está hecho todavía. */
export const cadenaDe = (estado: Estado): readonly number[] => deducir(estado).cadena;

export function situacionDe(estado: Estado, { numero, espera }: Tarea): Situacion {
  const hechas = hechasDe(estado);
  if (hechas.has(numero)) return 'hecha';
  if (estado.abierto.includes(numero)) return 'en-marcha';
  return espera.every((otra) => hechas.has(otra)) ? 'lista' : 'espera';
}

export const listasDe = (estado: Estado): readonly number[] =>
  tareasDe(estado.grafo)
    .filter((tarea) => situacionDe(estado, tarea) === 'lista')
    .map(({ numero }) => numero);

export interface Cuentas {
  readonly trabajo: number;
  readonly profundidad: number;
  /** Turnos cerrados en los que todos tuvieron algo que hacer, y en los que no. */
  readonly llenos: number;
  readonly sinLlenar: number;
  /** Lo que no puede bajar nadie, y lo que no pasa ningún voraz. */
  readonly suelo: number;
  readonly tope: number;
}

export function cuentasDe({ grafo, trabajadores, turnos }: Estado): Cuentas {
  const { trabajo, profundidad } = medidasDe(tareasDe(grafo));
  const llenos = turnos.filter(({ length }) => length === trabajadores).length;
  return {
    trabajo,
    profundidad,
    llenos,
    sinLlenar: turnos.length - llenos,
    suelo: Math.max(Math.ceil(trabajo / trabajadores), profundidad),
    tope: trabajo / trabajadores + profundidad,
  };
}

const plural = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;

/** Con coma y como mucho dos decimales. */
export const conComa = (numero: number): string => String(Math.round(numero * 100) / 100).replace('.', ',');

const dondeSeHizo = (
  { turnos }: Estado,
  numero: number,
): { readonly turno: number; readonly quien: number } | null => {
  const turno = turnos.findIndex((tareas) => tareas.includes(numero));
  const quien = turnos[turno]?.indexOf(numero);
  return quien === undefined ? null : { turno: turno + 1, quien: quien + 1 };
};

const VALOR: Readonly<Record<Situacion, string>> = {
  hecha: 'hecha',
  'en-marcha': 'en este turno',
  lista: 'lista',
  espera: 'espera',
};

function examinarTarea(estado: Estado, tarea: Tarea): PiezaViva {
  const { numero, espera, que } = tarea;
  const situacion = situacionDe(estado, tarea);
  const hechas = hechasDe(estado);
  const faltan = espera.filter((otra) => !hechas.has(otra));
  const donde = dondeSeHizo(estado, numero);
  const ahora = {
    hecha: donde === null ? '' : `La hizo el trabajador ${donde.quien} en el turno ${donde.turno}.`,
    'en-marcha': `La hace el trabajador ${estado.abierto.indexOf(numero) + 1}. Estará hecha cuando se cierre el turno.`,
    lista: 'No espera a ninguna, así que se le puede dar a cualquiera que esté libre.',
    espera: `Le falta que ${faltan.length === 1 ? 'esté hecha' : 'estén hechas'} la ${faltan.join(' y la ')}.`,
  }[situacion];
  return {
    id: `tarea-${numero}`,
    padre: null,
    nombre: `Tarea ${numero}`,
    valor:
      situacion === 'espera'
        ? `espera a ${faltan.length}`
        : donde === null
          ? VALOR[situacion]
          : `${VALOR[situacion]} en el turno ${donde.turno}`,
    explicacion: `${que} ${ahora}`,
    partes: [],
    relaciones: tareasDe(estado.grafo)
      .filter((otra) => otra.espera.includes(numero))
      .map((otra): RelacionViva => ({
        tipo: 'precede',
        hacia: `tarea-${otra.numero}`,
        explicacion: `La ${otra.numero} no se puede empezar hasta que esta esté hecha.`,
      })),
  };
}

function examinarTrabajador(estado: Estado, numero: number): PiezaViva {
  const suyas = estado.turnos.flatMap((tareas) => tareas[numero - 1] ?? []);
  const parado = estado.turnos.length - suyas.length;
  const tiene = estado.abierto[numero - 1];
  return {
    id: `trabajador-${numero}`,
    padre: null,
    nombre: `Trabajador ${numero}`,
    valor: tiene === undefined ? plural(suyas.length, 'hecha', 'hechas') : `con la tarea ${tiene}`,
    explicacion: `Hace una tarea por turno. Lleva ${plural(suyas.length, 'hecha', 'hechas')} y ha estado ${plural(parado, 'turno', 'turnos')} sin nada que hacer.`,
    partes: [],
    relaciones:
      tiene === undefined
        ? []
        : [{ tipo: 'posee', hacia: `tarea-${tiene}`, explicacion: 'Es lo que hace en este turno.' }],
  };
}

function examinarCuenta(estado: Estado, id: string): PiezaViva | null {
  const { trabajo, profundidad, llenos, sinLlenar, suelo, tope } = cuentasDe(estado);
  const { trabajadores } = estado;
  const comun = { id, padre: null, partes: [], relaciones: [] } as const;
  switch (id) {
    case 'llenos':
      return {
        ...comun,
        nombre: 'Turnos llenos',
        valor: String(llenos),
        explicacion: `En cada uno se han hecho ${plural(trabajadores, 'tarea', 'tareas')}. Hay ${trabajo} en total, así que no puede haber más de ${conComa(trabajo / trabajadores)}.`,
      };
    case 'sin-llenar':
      return {
        ...comun,
        nombre: 'Turnos sin llenar',
        valor: String(sinLlenar),
        explicacion: `Se hizo todo lo que estaba listo y sobró gente. En cada uno la cadena más larga pierde una tarea. Medía ${profundidad}, así que no puede haber más de ${profundidad}.`,
        relaciones: [
          {
            tipo: 'transforma',
            hacia: 'cadena',
            explicacion: 'Cada turno sin llenar la acorta en una tarea.',
          },
        ],
      };
    case 'cadena': {
      const cadena = cadenaDe(estado);
      return {
        ...comun,
        nombre: 'La cadena más larga que queda',
        valor: plural(cadena.length, 'tarea', 'tareas'),
        explicacion:
          cadena.length === 0
            ? 'No queda nada por hacer.'
            : `Son tareas que se esperan una a otra, de la ${cadena[0] ?? ''} a la ${cadena.at(-1) ?? ''}. Por muchos trabajadores que haya, faltan por lo menos ${plural(cadena.length, 'turno', 'turnos')}.`,
      };
    }
    case 'tope':
      return {
        ...comun,
        nombre: 'El tope',
        valor: `${conComa(tope)} turnos`,
        explicacion: `Los llenos que caben, ${conComa(trabajo / trabajadores)}, y los que se pueden quedar sin llenar, ${profundidad}. El mejor reparto posible tampoco baja de ${suelo}.`,
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const [, clase, cifras] = /^(tarea|trabajador)-([1-9]\d*)$/u.exec(id) ?? [];
  if (clase === undefined) return examinarCuenta(estado, id);
  const numero = Number(cifras);
  if (clase === 'trabajador')
    return numero <= estado.trabajadores ? examinarTrabajador(estado, numero) : null;
  const tarea = tareasDe(estado.grafo)[numero - 1];
  return tarea === undefined ? null : examinarTarea(estado, tarea);
}

const piezas = ({ grafo, trabajadores }: Estado): readonly string[] => [
  ...tareasDe(grafo).map(({ numero }) => `tarea-${numero}`),
  ...Array.from({ length: trabajadores }, (_, lugar) => `trabajador-${lugar + 1}`),
  'llenos',
  'sin-llenar',
  'cadena',
  'tope',
];

const cambiadas = (antes: Estado, ahora: Estado): readonly string[] =>
  piezas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function reducir(estado: Estado, { tarea: numero }: Accion) {
  const tarea = tareasDe(estado.grafo)[numero - 1];
  if (tarea === undefined) return { estado, sucesos: [{ tipo: 'no-existe', tarea: numero } as const] };
  const situacion = situacionDe(estado, tarea);
  if (situacion === 'espera') {
    const hechas = hechasDe(estado);
    const aCuantas = tarea.espera.filter((otra) => !hechas.has(otra)).length;
    return { estado, sucesos: [{ tipo: 'espera', tarea: numero, aCuantas } as const] };
  }
  if (situacion !== 'lista') return { estado, sucesos: [{ tipo: 'ya-dada', tarea: numero } as const] };

  const turno = estado.turnos.length + 1;
  const dada: Estado = { ...estado, abierto: [...estado.abierto, numero] };
  const trabajador = dada.abierto.length;
  const toma = { tipo: 'toma', tarea: numero, trabajador, turno } as const;
  if (trabajador < estado.trabajadores && listasDe(dada).length > 0)
    return { estado: dada, sucesos: [{ ...toma, piezas: cambiadas(estado, dada) }] };

  const cerrada: Estado = { ...estado, turnos: [...estado.turnos, dada.abierto], abierto: [] };
  const todas = cambiadas(estado, cerrada);
  const suyas = [`tarea-${numero}`, `trabajador-${trabajador}`];
  return {
    estado: cerrada,
    sucesos: [
      { ...toma, piezas: suyas },
      {
        tipo: 'cierra',
        turno,
        hechas: dada.abierto.length,
        trabajadores: estado.trabajadores,
        cadenaAntes: cadenaDe(estado).length,
        cadena: cadenaDe(cerrada).length,
        piezas: todas.filter((id) => !suyas.includes(id)),
      } as const,
    ],
  };
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'toma':
      return `El trabajador ${suceso.trabajador} hace la tarea ${suceso.tarea}.`;
    case 'cierra': {
      const { turno, hechas, trabajadores, cadenaAntes, cadena } = suceso;
      const queda =
        cadena === 0 ? 'No queda nada por hacer.' : `La cadena más larga pasa de ${cadenaAntes} a ${cadena}.`;
      if (hechas === trabajadores)
        return `Se cierra el turno ${turno}, lleno. ${cadena === cadenaAntes ? `La cadena más larga sigue midiendo ${cadena}.` : queda}`;
      return `Se cierra el turno ${turno} sin llenar, con ${plural(trabajadores - hechas, 'trabajador parado', 'trabajadores parados')}. ${queda}`;
    }
    case 'espera':
      return `La tarea ${suceso.tarea} no está lista. Espera a ${plural(suceso.aCuantas, 'tarea', 'tareas')} más.`;
    case 'ya-dada':
      return `La tarea ${suceso.tarea} ya la tiene alguien.`;
    case 'no-existe':
      return `No hay ninguna tarea ${suceso.tarea}.`;
  }
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-planificador-voraz',
  iniciar,
  reducir,
  siguiente: (estado) => {
    const [primera] = listasDe(estado);
    return primera === undefined ? null : { tarea: primera };
  },
  alternativas: (estado) => listasDe(estado).map((tarea) => ({ tarea })),
  describir: ({ tarea }, { abierto }) => `Dar la tarea ${tarea} al trabajador ${abierto.length + 1}`,
  reloj: {
    momento: ({ turnos }) => turnos.length,
    describir: (turno) => `turno ${turno}`,
  },
  narrar: (suceso) => ({ texto: narrar(suceso), ...('piezas' in suceso ? { piezas: suceso.piezas } : {}) }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'nadie empieza antes de tiempo',
      seCumple: ({ grafo, turnos }) => {
        const hechas = new Set<number>();
        return turnos.every((tareas) => {
          const aTiempo = tareas.every((numero) =>
            (tareasDe(grafo)[numero - 1]?.espera ?? []).every((otra) => hechas.has(otra)),
          );
          for (const numero of tareas) hechas.add(numero);
          return aTiempo;
        });
      },
    },
    {
      nombre: 'los llenos no pasan de T₁/P',
      seCumple: (estado) => {
        const { llenos, trabajo } = cuentasDe(estado);
        return llenos * estado.trabajadores <= trabajo;
      },
    },
    {
      nombre: 'sin llenar, T∞ como mucho',
      seCumple: (estado) => {
        const { sinLlenar, profundidad } = cuentasDe(estado);
        return sinLlenar + cadenaDe(estado).length <= profundidad;
      },
    },
  ],
};

const turnosDe = (finales: readonly Final<Estado>[]): readonly number[] =>
  [...new Set(finales.map(({ estado }) => estado.turnos.length))].sort((uno, otro) => uno - otro);

const ordenarCuatro: Escena = {
  id: 'ordenar-cuatro',
  titulo: 'Ordenar cuatro números entre dos',
  invitacion:
    'Cada cuadro con número es una tarea, y se hace en un turno. Las líneas dicen a cuáles espera. Mira en qué turnos trabajan los dos y en cuáles sobra uno. Los huecos pintados son los turnos que todavía pueden salir sin llenar, uno por cada tarea de la cadena.',
  configuracion: { grafo: 'ordenar-cuatro', trabajadores: 2 },
  horizonte: 12,
  fotogramas: [0, 4, 8, 12],
  prediccion: {
    pregunta:
      '¿En cuántos turnos acaban dos trabajadores 12 tareas, si la cadena más larga tiene 7 y cogen siempre la primera que esté lista?',
    opciones: ['En 6, la mitad de 12', 'En 7, lo que mide la cadena', 'En 8', 'En 13, el tope'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [6, 7, 8, 13].indexOf(estado.turnos.length),
    explicacion: ([{ estado }]) => {
      const { llenos, sinLlenar, suelo } = cuentasDe(estado);
      return `Acaban en ${estado.turnos.length}, con ${llenos} turnos llenos y ${sinLlenar} sin llenar. En menos de ${suelo} no puede ser, porque es lo que mide la cadena. La última mezcla son cuatro tareas en fila, y mientras se hace hay un trabajador parado.`;
    },
  },
};

const aQuienElijas: Escena = {
  id: 'a-quien-elijas',
  titulo: 'Elegir cualquiera de las que están listas',
  invitacion:
    'Hay dos trabajadores, cuatro tareas sueltas y otras cuatro en fila. Elige tú cuál toca. Busca el orden que menos tarda y el que más.',
  configuracion: { grafo: 'fila-y-sueltas', trabajadores: 2 },
  horizonte: 8,
  fotogramas: [0, 2, 4, 8],
  prediccion: {
    pregunta: '¿Importa qué dos tareas coge el planificador, si hay más de dos listas?',
    opciones: [
      'No, siempre se acaba en 4 turnos',
      'Sí, unas veces en 4 y otras en más, sin pasar de 8',
      'Sí, y con mala suerte se pasa de 8',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const turnos = turnosDe(finales);
      if ((turnos.at(-1) ?? 0) > 8) return 2;
      return turnos.length > 1 ? 1 : 0;
    },
    explicacion: (finales) => {
      const turnos = turnosDe(finales);
      return `Puede acabar en ${turnos.slice(0, -1).join(', ')} o ${turnos.at(-1) ?? ''} turnos. Lo mejor es empezar ya la fila, porque tiene que hacerse una a una. Si se dejan para el final sus cuatro tareas, uno de los dos no tiene nada que hacer. El tope, que aquí es 8, vale para cualquier orden.`;
    },
  },
};

const elDoble: Escena = {
  id: 'el-doble-de-gente',
  titulo: 'Poner al doble',
  invitacion:
    'Son tres filas de cuatro tareas. Hay 12 en total y la cadena más larga tiene 4, así que se pueden repartir entre tres. Compara tres trabajadores con seis.',
  configuracion: { grafo: 'tres-filas', trabajadores: 3 },
  comparar: {
    rotulos: ['Tres', 'Seis'],
    configuracion: { grafo: 'tres-filas', trabajadores: 6 },
  },
  horizonte: 12,
  fotogramas: [0, 6, 12],
  prediccion: {
    pregunta: '¿Cuánto se gana al pasar de tres trabajadores a seis?',
    opciones: ['Se tarda la mitad', 'Se tarda un turno menos', 'Nada'],
    segun: 'las-dos-historias',
    correcta: ([tres, seis]) => {
      const antes = tres.estado.turnos.length;
      const ahora = seis.estado.turnos.length;
      if (ahora * 2 <= antes) return 0;
      return ahora < antes ? 1 : 2;
    },
    explicacion: ([tres, seis]) =>
      `Con tres son ${tres.estado.turnos.length} turnos y con seis, ${seis.estado.turnos.length}. En cada turno solo hay tres tareas listas, una por fila, y los otros tres trabajadores no tienen nada que coger.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion: 'Cambia el grafo y cuántos trabajadores hay. Abajo se ve cuánto falta para el tope.',
  configuracion: { grafo: 'bucle', trabajadores: 3 },
  horizonte: 18,
  fotogramas: [0, 9, 18],
};

const ficha: FichaDeMesa = {
  id: 'ins-planificador-voraz',
  titulo: 'Un planificador que no se lo piensa',
  resumen:
    'Un grafo de tareas se reparte entre varios trabajadores. En cada turno se cogen las que están listas, sin mirar cuáles. Se cuentan los turnos llenos y los que no, y los dos juntos no pasan nunca del tope.',
  representa: [
    'En cada turno se hacen P tareas de las que están listas, y si hay menos se hacen todas.',
    'Los turnos llenos no pueden ser más de T₁/P, ni los que se quedan sin llenar más de T∞. Es la demostración del capítulo, turno a turno.',
    'Se puede elegir cualquier tarea que esté lista. El tope vale para todas las elecciones.',
  ],
  omite: [
    'Todas las tareas duran lo mismo. En un programa unas son mil veces más largas que otras.',
    'Saber qué está lista y dársela a alguien no cuesta nada. En una máquina hay que ir a buscarla, y de eso trata lo que sigue en el capítulo.',
    'No se ve la memoria. Dos tareas seguidas en el mismo núcleo encuentran sus datos en la caché, y repartidas, no.',
  ],
  fuentes: [
    { recurso: 'mit-6172-2018-lec07', lugar: 'diap. 39 a 43' },
    { recurso: 'acar-blelloch-2022-cmu15210', lugar: '«Greedy Scheduling», pp. 110 y 111 del PDF' },
  ],
};

export const mesaDelVoraz: MesaVoraz = {
  ficha,
  motor,
  escenarios: [ordenarCuatro, aQuienElijas, elDoble, libre],
};

export default registrar(mesaDelVoraz);
