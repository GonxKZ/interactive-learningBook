/** Las piezas del árbol del tiempo virtual y lo que valen en cada momento. */
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { altura, enOrden } from './arbol.ts';
import type { Arbol, Nodo } from './arbol.ts';
import { lePertenece, leToca, listas, medio, pesoTotal, PESO_DE_CERO, puedeElegirse } from './maquina.ts';
import type { Estado, Rato, Suceso, Tarea } from './maquina.ts';
import { conSigno, deNice, enMs, enTanto, justo, peso, porQueFue, velocidad } from './textos.ts';

export const idDe = ({ nombre }: Pick<Tarea, 'nombre'>): string => `tarea-${nombre.toLowerCase()}`;
/** Un rato se llama por cuándo empieza, que no cambia aunque siga creciendo. */
export const idDeRato = ({ desde }: Pick<Rato, 'desde'>): string => `procesador/desde-${String(desde)}`;
export const idDeReloj = ({ nombre }: Pick<Tarea, 'nombre'>): string => `relojes/de-${nombre.toLowerCase()}`;

export const piezas = ({ tareas }: Estado): readonly string[] => [
  'procesador',
  'arbol',
  ...(tareas.some(({ ritmo, despierta }) => ritmo !== null || despierta !== null) ? ['durmiendo'] : []),
  'relojes',
  'media',
];

function buscar(arbol: Arbol<string>, nombre: string): Nodo<string> | undefined {
  return enOrden(arbol).find(({ valor }) => valor === nombre);
}

function examinarProcesador(estado: Estado): PiezaViva {
  const ultimo = estado.ratos.at(-1);
  const sigue = leToca(estado);
  return {
    id: 'procesador',
    padre: null,
    nombre: 'El procesador',
    valor:
      ultimo === undefined
        ? 'Libre'
        : `Hasta los ${justo(ultimo.hasta)} ${ultimo.quien === null ? 'parado' : `ha sido de ${ultimo.quien}`}`,
    explicacion:
      sigue === undefined
        ? 'No hay nadie que quiera correr.'
        : `La siguiente es ${sigue.nombre}, durante ${enMs(lePertenece(estado, sigue))} como mucho.`,
    partes: estado.ratos.map(idDeRato),
    relaciones:
      sigue === undefined
        ? []
        : [{ tipo: 'necesita', hacia: idDe(sigue), explicacion: 'Es la que toca según la regla.' }],
  };
}

function examinarArbol(estado: Estado): PiezaViva {
  const { arbol } = estado;
  const nodos = enOrden(arbol);
  return {
    id: 'arbol',
    padre: null,
    nombre: 'El árbol',
    valor: nodos.length === 1 ? '1 tarea' : `${nodos.length} tareas`,
    explicacion:
      arbol === null
        ? 'Está vacío, porque duermen todas.'
        : `Ordenado por ${estado.reglas.reparto === 'cfs' ? 'tiempo virtual' : 'plazo'}, de izquierda a derecha. Para llegar a cualquiera hay que mirar ${altura(arbol)} como mucho.`,
    partes: nodos.map(({ valor }) => idDe({ nombre: valor })),
    relaciones: [],
  };
}

function examinarMedia(estado: Estado): PiezaViva {
  const despiertas = listas(estado);
  return {
    id: 'media',
    padre: null,
    nombre: 'La media del tiempo virtual',
    valor: enMs(medio(despiertas)),
    explicacion:
      'Por donde irían todas si el reparto fuera perfecto en cada instante. A la que va por debajo se le debe procesador. A la que va por encima se le ha adelantado.',
    partes: [],
    relaciones: [],
  };
}

function comoVa(estado: Estado, tarea: Tarea): string {
  const despiertas = listas(estado);
  const parte = `Le toca el ${enTanto(tarea.peso / pesoTotal(despiertas))} y ha corrido ${enMs(tarea.corrido)}.`;
  if (estado.reglas.reparto === 'cfs') return parte;
  const lejos = Math.round(Math.abs(medio(despiertas) - tarea.virtual));
  // Si se lleva tan poco que redondeado sale 0, entero.
  const cuanto = enMs(lejos) === enMs(0) ? justo(lejos) : enMs(lejos);
  const cuenta = puedeElegirse(despiertas, tarea)
    ? `Va ${lejos === 0 ? 'por la media' : `${cuanto} por detrás de la media`}, así que puede elegirse.`
    : `Va ${lejos === 0 ? 'una pizca' : cuanto} por delante de la media, y tiene que esperar a que la alcancen.`;
  return `${parte} ${cuenta} Su plazo es ${enMs(tarea.plazo)}.`;
}

function examinarTarea(estado: Estado, tarea: Tarea): PiezaViva {
  const nodo = buscar(estado.arbol, tarea.nombre);
  const hijos: readonly (readonly [Arbol<string> | undefined, string])[] = [
    [nodo?.izquierdo, 'Su hijo izquierdo, con un número más bajo o igual.'],
    [nodo?.derecho, 'Su hijo derecho, con un número más alto o igual.'],
  ];
  const relaciones = hijos.flatMap(([hijo, explicacion]): readonly RelacionViva[] =>
    hijo === undefined || hijo === null
      ? []
      : [{ tipo: 'apunta', hacia: idDe({ nombre: hijo.valor }), explicacion }],
  );
  const color = nodo === undefined ? '' : ` En el árbol es un nodo ${nodo.rojo ? 'rojo' : 'negro'}.`;
  return {
    id: idDe(tarea),
    padre: nodo === undefined ? 'durmiendo' : 'arbol',
    nombre: `Tarea ${tarea.nombre}`,
    valor: enMs(tarea.virtual),
    cifras: [
      { nombre: 'Nice', valor: conSigno(tarea.nice), categoria: 'ilustracion' },
      { nombre: 'Ha corrido', valor: justo(tarea.corrido), categoria: 'ilustracion' },
    ],
    explicacion:
      nodo === undefined
        ? `Duerme hasta los ${enMs(tarea.despierta ?? 0)}. Mientras tanto no está en el árbol y su reloj no avanza.`
        : `Tiene ${deNice(tarea.nice)}, que son ${peso(tarea.peso)} de peso. ${comoVa(estado, tarea)}${color}`,
    partes: [],
    relaciones,
  };
}

function examinarRato(estado: Estado, rato: Rato): PiezaViva {
  const { quien, desde, hasta } = rato;
  const comun = { id: idDeRato(rato), padre: 'procesador', valor: `de ${justo(desde)} a ${justo(hasta)}` };
  if (quien === null)
    return {
      ...comun,
      nombre: 'Parado',
      explicacion: 'Dormían todas, y no había a quién poner.',
      partes: [],
      relaciones: [],
    };
  const rivales = new Set(
    rato.elecciones.flatMap(({ candidatas }) => candidatas.map(({ nombre }) => nombre)),
  );
  rivales.delete(quien);
  return {
    ...comun,
    nombre: `Corre ${quien}`,
    explicacion: porQueFue(estado.reglas.reparto, rato),
    partes: [],
    relaciones: [
      { tipo: 'posee', hacia: idDe({ nombre: quien }), explicacion: 'Era quien tenía el procesador.' },
      ...[...rivales].map((nombre) => ({
        tipo: 'compite' as const,
        hacia: idDe({ nombre }),
        explicacion: 'También quería correr, y se quedó esperando.',
      })),
    ],
  };
}

function examinarReloj(tarea: Tarea): PiezaViva {
  const { nombre, reloj, virtual, corrido, nice } = tarea;
  const puesto = reloj
    .filter((tramo) => tramo.peso === null)
    .reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);
  const saltos = puesto === 0 ? '' : ` Al despertar se lo adelantaron ${enMs(puesto)}, que no ha corrido.`;
  return {
    id: idDeReloj(tarea),
    padre: 'relojes',
    nombre: `El reloj de ${nombre}`,
    valor: enMs(virtual),
    explicacion: `Con ${deNice(nice)}, ${velocidad(tarea.peso)}. Ha corrido ${enMs(corrido)} de verdad.${saltos}`,
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: idDe(tarea), explicacion: 'Es lo que se mira para ordenarla en el árbol.' },
    ],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (!piezas(estado).includes(id)) {
    const tarea = estado.tareas.find((candidata) => idDe(candidata) === id);
    if (tarea !== undefined) return examinarTarea(estado, tarea);
    const conReloj = estado.tareas.find((candidata) => idDeReloj(candidata) === id);
    if (conReloj !== undefined) return examinarReloj(conReloj);
    const rato = estado.ratos.find((candidato) => idDeRato(candidato) === id);
    return rato === undefined ? null : examinarRato(estado, rato);
  }
  if (id === 'relojes')
    return {
      id,
      padre: null,
      nombre: 'Los relojes',
      valor: `Van ${justo(estado.ahora)} de verdad`,
      explicacion: `Cada uno mide el tiempo virtual de una tarea. Solo avanza mientras corre, y con ${String(PESO_DE_CERO)} de peso va a la hora.`,
      partes: estado.tareas.map(idDeReloj),
      relaciones: [],
    };
  if (id === 'procesador') return examinarProcesador(estado);
  if (id === 'arbol') return examinarArbol(estado);
  if (id === 'media') return examinarMedia(estado);
  const dormidas = estado.tareas.filter(({ despierta }) => despierta !== null);
  return {
    id: 'durmiendo',
    padre: null,
    nombre: 'Durmiendo',
    valor: String(dormidas.length),
    explicacion: 'Las que esperan algo. No compiten por el procesador y no están en el árbol.',
    partes: dormidas.map(idDe),
    relaciones: [],
  };
}

export function piezasDe(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'corre':
      return ['procesador', idDe({ nombre: suceso.quien })];
    case 'despierta':
      return [idDe({ nombre: suceso.quien }), 'arbol'];
    case 'nice':
      return [idDe({ nombre: suceso.quien })];
    case 'parado':
      return ['procesador'];
    case 'no-existe':
    case 'nadie':
      return [];
  }
}
