/** Las pruebas de una función de L, y cuántos de sus mutantes notan. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { llamar, mutantesDe } from './mutantes.ts';
import type { Funcion, Mutante } from './mutantes.ts';

/** Con qué se llama a la función. Lo que tiene que salir es lo que da la función sin tocar. */
export type Argumentos = readonly string[];

export interface Configuracion {
  readonly funcion: Funcion;
  /** Las pruebas que se pasan, en orden. */
  readonly pruebas: readonly Argumentos[];
}

export interface PruebaPasada {
  readonly argumentos: Argumentos;
  readonly esperado: string;
}

export interface Estado extends Configuracion {
  readonly mutantes: readonly Mutante[];
  readonly pasadas: readonly PruebaPasada[];
  /** Para cada mutante, el número de la primera prueba que lo mata, contando desde uno, o `null` si vive. */
  readonly muertos: readonly (number | null)[];
  /** Cuántas de las que traía la mesa se han pasado ya. */
  readonly turno: number;
}

export type Accion = { readonly tipo: 'pasa' } | { readonly tipo: 'prueba'; readonly argumentos: Argumentos };

export type Suceso = (
  | {
      readonly tipo: 'pasada';
      readonly llamada: string;
      readonly esperado: string;
      readonly mueren: number;
      readonly vivos: number;
    }
  | { readonly tipo: 'ultima'; readonly vivos: number; readonly todos: number }
  | { readonly tipo: 'repetida'; readonly llamada: string }
  | { readonly tipo: 'no-vale'; readonly hacen: number }
  | { readonly tipo: 'nada-que-pasar' }
) & { readonly piezas: readonly IdPieza[] };

const vivosDe = ({ muertos }: Pick<Estado, 'muertos'>): number =>
  muertos.filter((prueba) => prueba === null).length;
export const proporcion = ({ muertos }: Pick<Estado, 'muertos'>): number =>
  muertos.length === 0 ? 0 : Math.floor((100 * (muertos.length - vivosDe({ muertos }))) / muertos.length);
const escribir = ({ nombre }: Funcion, argumentos: Argumentos): string =>
  `${nombre}(${argumentos.join(', ')})`;
const decir = ({ habia, pone }: Mutante): string => `\`${habia}\` por \`${pone}\``;

const RAICES = ['funcion', 'pruebas', 'mutantes', 'proporcion'] as const;

function piezaDePrueba({ funcion, pasadas, muertos }: Estado, id: IdPieza): PiezaViva | null {
  const numero = Number(id.split('/')[1]);
  const prueba = pasadas[numero - 1];
  if (prueba === undefined || id !== `pruebas/${numero}`) return null;
  const suyos = muertos.flatMap((quien, lugar) => (quien === numero ? [lugar + 1] : []));
  return {
    id,
    padre: 'pruebas',
    nombre: `Prueba ${numero}`,
    valor: `\`${escribir(funcion, prueba.argumentos)}\` da ${prueba.esperado}`,
    explicacion:
      suyos.length === 0
        ? 'Todos los mutantes que quedaban dan lo mismo. No ha matado a ninguno.'
        : `Ha matado a ${suyos.length === 1 ? 'uno' : suyos.length} que las anteriores no habían visto.`,
    partes: [],
    relaciones: suyos.map((mutante) => ({
      tipo: 'invalida',
      hacia: `mutantes/${mutante}`,
      explicacion: 'Con esa llamada, el mutante da otra cosa.',
    })),
  };
}

/** Lo que da el mutante con la prueba que lo mata, y lo que tenía que dar. */
function porQueMuere({ funcion, pasadas }: Estado, { fuente }: Mutante, prueba: number | null): string {
  const suya = prueba === null ? undefined : pasadas[prueba - 1];
  if (suya === undefined) return 'Ninguna prueba lo distingue de la función buena.';
  const { argumentos, esperado } = suya;
  return `\`${escribir(funcion, argumentos)}\` tiene que dar ${esperado}, y con él da ${llamar(funcion, fuente, argumentos)}.`;
}

function piezaDeMutante(estado: Estado, id: IdPieza): PiezaViva | null {
  const { mutantes, muertos } = estado;
  const numero = Number(id.split('/')[1]);
  const mutante = mutantes[numero - 1];
  if (mutante === undefined || id !== `mutantes/${numero}`) return null;
  const prueba = muertos[numero - 1] ?? null;
  return {
    id,
    padre: 'mutantes',
    nombre: `Mutante ${numero}`,
    valor: prueba === null ? 'vivo' : `muerto por la prueba ${prueba}`,
    explicacion: `Cambia ${decir(mutante)} en la línea ${mutante.linea}. ${porQueMuere(estado, mutante, prueba)}`,
    partes: [],
    relaciones: [
      { tipo: 'copia', hacia: 'funcion', explicacion: 'Es la misma función con una sola cosa cambiada.' },
    ],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { funcion, pasadas, mutantes } = estado;
  const base = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'funcion':
      return {
        ...base,
        nombre: 'La función',
        valor: `\`${funcion.nombre}\``,
        explicacion: 'Es la buena. Lo que da ella es lo que tienen que dar los demás.',
      };
    case 'pruebas':
      return {
        ...base,
        nombre: 'Las pruebas',
        valor: String(pasadas.length),
        explicacion: 'Cada una llama a la función con unos números. Con la función buena pasan todas.',
        partes: pasadas.map((_, lugar): IdPieza => `pruebas/${lugar + 1}`),
      };
    case 'mutantes':
      return {
        ...base,
        nombre: 'Los mutantes',
        valor: `${vivosDe(estado)} vivos de ${mutantes.length}`,
        explicacion: 'Un mutante muere cuando alguna prueba da con él un resultado que no es el bueno.',
        partes: mutantes.map((_, lugar): IdPieza => `mutantes/${lugar + 1}`),
      };
    case 'proporcion':
      return {
        ...base,
        nombre: 'Mutantes muertos',
        valor: `${proporcion(estado)} %`,
        explicacion: 'Dice cuántos de estos cambios notarían las pruebas si alguien los hiciera sin querer.',
        relaciones: [
          { tipo: 'describe', hacia: 'pruebas', explicacion: 'Mide las pruebas, y no la función.' },
        ],
      };
    default:
      return id.startsWith('pruebas/') ? piezaDePrueba(estado, id) : piezaDeMutante(estado, id);
  }
}

const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

const esEnt = (texto: string): boolean =>
  /^-?[0-9]{1,19}$/u.test(texto) && BigInt.asIntN(64, BigInt(texto)) === BigInt(texto);
const vale = ({ funcion }: Estado, argumentos: Argumentos): boolean =>
  argumentos.length === funcion.parametros && argumentos.every((texto) => esEnt(texto));
const yaEsta = ({ pasadas }: Estado, argumentos: Argumentos): boolean =>
  pasadas.some((prueba) => prueba.argumentos.join() === argumentos.join());

/** Pasa una prueba a todos los mutantes que siguen vivos. */
function probar(antes: Estado, argumentos: Argumentos, turno: number): Transicion<Estado, Suceso> {
  const { funcion, mutantes, pasadas, muertos } = antes;
  const esperado = llamar(funcion, funcion.fuente, argumentos);
  const numero = pasadas.length + 1;
  const estado: Estado = {
    ...antes,
    turno,
    pasadas: [...pasadas, { argumentos, esperado }],
    muertos: mutantes.map(({ fuente }, lugar) => {
      const prueba = muertos[lugar] ?? null;
      return prueba === null && llamar(funcion, fuente, argumentos) !== esperado ? numero : prueba;
    }),
  };
  const vivos = vivosDe(estado);
  const sucesos: Suceso[] = [
    {
      tipo: 'pasada',
      llamada: escribir(funcion, argumentos),
      esperado,
      mueren: vivosDe(antes) - vivos,
      vivos,
      piezas: cambiadas(antes, estado),
    },
  ];
  if (turno === antes.pruebas.length && antes.turno < turno)
    sucesos.push({ tipo: 'ultima', vivos, todos: mutantes.length, piezas: ['proporcion'] });
  return { estado, sucesos };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'pasa') {
    const argumentos = estado.pruebas[estado.turno];
    if (argumentos === undefined)
      return { estado, sucesos: [{ tipo: 'nada-que-pasar', piezas: ['pruebas'] }] };
    return probar(estado, argumentos, estado.turno + 1);
  }
  if (!vale(estado, accion.argumentos))
    return { estado, sucesos: [{ tipo: 'no-vale', hacen: estado.funcion.parametros, piezas: ['funcion'] }] };
  const argumentos = accion.argumentos.map((texto) => BigInt(texto).toString());
  if (yaEsta(estado, argumentos))
    return {
      estado,
      sucesos: [{ tipo: 'repetida', llamada: escribir(estado.funcion, argumentos), piezas: ['pruebas'] }],
    };
  return probar(estado, argumentos, estado.turno);
}

function describir(accion: Accion, estado: Estado): string {
  const argumentos = accion.tipo === 'pasa' ? estado.pruebas[estado.turno] : accion.argumentos;
  if (argumentos === undefined) return 'No quedan pruebas que pasar';
  return vale(estado, argumentos)
    ? `Prueba \`${escribir(estado.funcion, argumentos)}\``
    : 'Eso no es una prueba';
}

const deCuantos = (cuantos: number): string =>
  cuantos === 0 ? 'No muere ninguno' : cuantos === 1 ? 'Muere uno' : `Mueren ${cuantos}`;
const quedan = (vivos: number): string =>
  vivos === 0 ? 'no queda ninguno vivo' : vivos === 1 ? 'queda uno vivo' : `quedan ${vivos} vivos`;

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'pasada':
      return `\`${suceso.llamada}\` tiene que dar ${suceso.esperado}. ${deCuantos(suceso.mueren)}, y ${quedan(suceso.vivos)}.`;
    case 'ultima':
      return `Era la última. De ${suceso.todos} mutantes ${quedan(suceso.vivos)}.`;
    case 'repetida':
      return `\`${suceso.llamada}\` ya estaba. Repetirla no mata a nadie más.`;
    case 'no-vale':
      return `La función recibe ${suceso.hacen === 1 ? 'un entero' : 'dos enteros'} de 64 bits.`;
    case 'nada-que-pasar':
      return 'No quedan pruebas que pasar. Puedes escribir tú otra.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-mutantes-de-l',
  iniciar: (configuracion) => {
    const mutantes = mutantesDe(configuracion.funcion);
    return { ...configuracion, mutantes, pasadas: [], muertos: mutantes.map(() => null), turno: 0 };
  },
  reducir,
  siguiente: ({ turno, pruebas }) => (turno < pruebas.length ? { tipo: 'pasa' } : null),
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'la función buena pasa todas las pruebas',
      seCumple: ({ funcion, pasadas }) =>
        pasadas.every(({ argumentos, esperado }) => llamar(funcion, funcion.fuente, argumentos) === esperado),
    },
    {
      nombre: 'a cada mutante muerto lo mata la primera prueba que lo distingue, y los vivos las pasan todas',
      seCumple: ({ funcion, mutantes, pasadas, muertos }) =>
        mutantes.every(({ fuente }, lugar) => {
          const cual = pasadas.findIndex(
            ({ argumentos, esperado }) => llamar(funcion, fuente, argumentos) !== esperado,
          );
          return muertos[lugar] === (cual === -1 ? null : cual + 1);
        }),
    },
    {
      nombre: 'hay un veredicto para cada mutante',
      seCumple: ({ mutantes, muertos }) => mutantes.length === muertos.length,
    },
  ],
};
