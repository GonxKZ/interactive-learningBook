/** Lo que se puede señalar en el planificador: el reloj, el procesador, las listas y cada tarea. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { historia, idDeTarea, rato } from './piezas-de-la-historia.ts';
import type { Estado, EstadoDeTarea, TareaViva } from './planificador.ts';

const SITIOS: Readonly<Record<EstadoDeTarea, string>> = {
  'en-ejecucion': 'procesador',
  lista: 'listas',
  bloqueada: 'bloqueadas',
  suspendida: 'suspendidas',
};

export const piezas = ({ politica }: Estado): readonly string[] => [
  'reloj',
  'procesador',
  'listas',
  'bloqueadas',
  ...(politica === 'superbucle' ? [] : ['suspendidas']),
];

const las = ({ tareas }: Estado, estado: EstadoDeTarea): readonly string[] =>
  tareas.flatMap((tarea, i) => (tarea.estado === estado ? [idDeTarea(i)] : []));

const cuantas = (partes: readonly string[]): string => {
  if (partes.length === 0) return 'ninguna';
  return partes.length === 1 ? '1 tarea' : `${partes.length} tareas`;
};

const enumerar = (momentos: readonly number[]): string =>
  momentos.length < 2
    ? momentos.join('')
    : `${momentos.slice(0, -1).join(', ')} y ${String(momentos.at(-1) ?? '')}`;

function reloj({ ahora, tic, politica }: Estado): PiezaViva {
  return {
    id: 'reloj',
    padre: null,
    nombre: 'El reloj',
    valor: `${ahora} ms`,
    explicacion:
      politica === 'superbucle'
        ? 'El bucle lo mira en cada vuelta. No hay ninguna interrupción que lo haga por él.'
        : `Interrumpe cada ${tic} ms. En cada tic el planificador despierta a quien le toca y mira si hay que cambiar de tarea.`,
    termino: 'tic-del-sistema',
    partes: [],
    relaciones: [],
  };
}

function procesador(estado: Estado): PiezaViva {
  const dentro = estado.actual === null ? null : (estado.tareas[estado.actual] ?? null);
  return {
    id: 'procesador',
    padre: null,
    nombre: 'El procesador',
    valor: dentro === null ? 'libre' : `lo tiene «${dentro.nombre}»`,
    explicacion: 'Solo hay uno, así que solo corre una tarea a la vez.',
    cifras: [
      { nombre: 'Cambios de tarea', valor: String(estado.cambios), categoria: 'ilustracion' },
      { nombre: 'Tiempo sin hacer nada', valor: `${estado.ocioso} ms`, categoria: 'ilustracion' },
    ],
    partes: las(estado, 'en-ejecucion'),
    relaciones: [],
  };
}

function grupo(estado: Estado, como: Exclude<EstadoDeTarea, 'en-ejecucion'>): PiezaViva {
  const partes = las(estado, como);
  const textos = {
    lista: ['Listas', 'Podrían correr ahora mismo y no corren porque otra tiene el procesador.'],
    bloqueada: ['Bloqueadas', 'Esperan a que llegue su momento. Mientras tanto no gastan procesador.'],
    suspendida: ['Suspendidas', 'Alguien las ha apartado. No las despiertan ni el reloj ni los avisos.'],
  } as const satisfies Record<typeof como, readonly [string, string]>;
  const [nombre, explicacion] = textos[como];
  return {
    id: SITIOS[como],
    padre: null,
    nombre,
    valor: cuantas(partes),
    explicacion,
    partes,
    relaciones: [],
  };
}

function valorDeTarea({ estado, despierta }: TareaViva): string {
  if (estado === 'en-ejecucion') return 'en ejecución';
  if (estado === 'bloqueada' && despierta !== null) return `bloqueada hasta el ${despierta}`;
  return estado;
}

function relacionesDeTarea(estado: Estado, tarea: TareaViva): readonly RelacionViva[] {
  if (tarea.estado === 'bloqueada') {
    return [{ tipo: 'espera', hacia: 'reloj', explicacion: 'Vuelve a la lista cuando llegue su momento.' }];
  }
  const quien = estado.actual === null ? undefined : estado.tareas[estado.actual];
  if (tarea.estado !== 'lista' || estado.actual === null || quien === undefined) return [];
  return [
    {
      tipo: 'espera',
      hacia: idDeTarea(estado.actual),
      explicacion:
        estado.politica === 'expropiativa'
          ? `Corre «${quien.nombre}», que tiene prioridad ${quien.prioridad}. Esta tiene ${tarea.prioridad}.`
          : `No corre hasta que «${quien.nombre}» suelte el procesador por su cuenta.`,
    },
  ];
}

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

function ficha(estado: Estado, tarea: TareaViva, id: string): PiezaViva {
  const { ritmo, nombre } = tarea;
  return {
    id,
    padre: SITIOS[tarea.estado],
    nombre: `Tarea «${nombre}»`,
    valor: valorDeTarea(tarea),
    explicacion:
      ritmo === null
        ? 'Nunca espera nada, así que siempre tiene algo que calcular.'
        : `Le toca cada ${ritmo.periodo} ms y necesita ${ritmo.trabajo} ms de procesador cada vez.`,
    termino: 'tarea',
    cifras: [
      cifra('Prioridad', String(tarea.prioridad)),
      cifra('Ha corrido', `${tarea.corrido} ms`),
      cifra('Lo más que ha esperado', `${tarea.peorEspera} ms`),
      ...(ritmo === null ? [] : [cifra('Trabajos acabados', String(tarea.hechas))]),
    ],
    partes: [`${id}/trabajo`, `${id}/vencidas`, `${id}/historia`],
    relaciones: relacionesDeTarea(estado, tarea),
  };
}

function trabajo(tarea: TareaViva, padre: string): PiezaViva {
  return {
    id: `${padre}/trabajo`,
    padre,
    nombre: 'Lo que le falta',
    valor: tarea.queda === null ? 'no se acaba nunca' : `${tarea.queda} ms`,
    explicacion: tarea.empezada
      ? 'Está a medias. Los registros y las variables con las que sigue están guardados en su pila.'
      : 'Todavía no ha empezado este trabajo.',
    partes: [],
    relaciones: [],
  };
}

function vencidas({ vencidas: momentos }: TareaViva, padre: string): PiezaViva {
  return {
    id: `${padre}/vencidas`,
    padre,
    nombre: 'Trabajos pendientes',
    valor: momentos.length === 0 ? 'ninguno' : `desde el ${enumerar(momentos)}`,
    explicacion:
      momentos.length > 1
        ? 'Los momentos en que le tocó trabajar y aún no ha acabado. Con más de uno, va con retraso.'
        : 'Los momentos en que le tocó trabajar y aún no ha acabado.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'reloj':
      return reloj(estado);
    case 'procesador':
      return procesador(estado);
    case 'listas':
      return grupo(estado, 'lista');
    case 'bloqueadas':
      return grupo(estado, 'bloqueada');
    case 'suspendidas':
      return estado.politica === 'superbucle' ? null : grupo(estado, 'suspendida');
    default:
      return examinarTarea(estado, id);
  }
}

function examinarTarea(estado: Estado, id: string): PiezaViva | null {
  const [, numero, parte, desde] =
    /^tarea-([1-9]\d*)(?:\/(trabajo|vencidas|historia|rato-(\d+)))?$/u.exec(id) ?? [];
  const cual = Number(numero) - 1;
  const tarea = estado.tareas[cual];
  if (tarea === undefined) return null;
  const suya = idDeTarea(cual);
  if (parte === undefined) return ficha(estado, tarea, suya);
  if (desde !== undefined) return rato(estado, cual, Number(desde));
  if (parte === 'historia') return historia(estado, cual);
  return parte === 'trabajo' ? trabajo(tarea, suya) : vencidas(tarea, suya);
}
