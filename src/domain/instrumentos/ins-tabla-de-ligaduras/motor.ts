/**
 * Cinco argumentos que caen por cuatro funciones que se llaman igual. Cada uno se queda en la primera que le vale, que es la
 * que elegiría el compilador, y el que llega al suelo no compila. Las funciones se quitan y se ponen.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, PiezaViva, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { ARGUMENTOS, CLASES, comoSeEscribe, probar, REFERENCIAS } from './ligar.ts';
import type { Argumento, Referencia, Tipo } from './ligar.ts';

/** Las que están escritas en el programa. */
export type Puestas = Readonly<Record<Referencia, boolean>>;
export interface Configuracion {
  readonly tipo: Tipo;
  readonly puestas: Puestas;
}

/** Por encima de todas, a la altura de una función, o en el suelo. */
export type Altura = 'arriba' | Referencia | 'suelo';
export interface Bola {
  readonly en: Altura;
  readonly quieta: boolean;
}
export interface Estado extends Configuracion {
  readonly bolas: Readonly<Record<Argumento, Bola>>;
}

export type Accion =
  | { readonly tipo: 'caer' }
  | { readonly tipo: 'quitar-o-poner'; readonly funcion: Referencia }
  | { readonly tipo: 'cambiar-de-tipo'; readonly a: Tipo };

/** Los que se han quedado en un sitio en este paso. */
export interface Grupo {
  readonly en: Referencia | 'suelo';
  readonly son: readonly Argumento[];
}
export type Suceso = { readonly cambian: readonly IdPieza[]; readonly de: Tipo } & (
  | { readonly tipo: 'caen'; readonly seQuedan: readonly Grupo[]; readonly siguen: readonly Argumento[] }
  | {
      readonly tipo: 'funcion';
      readonly funcion: Referencia;
      readonly puesta: boolean;
      readonly seMueven: readonly Argumento[];
    }
  | { readonly tipo: 'otro-tipo' }
  | { readonly tipo: 'todos-quietos' }
);

/* Cómo caen ----------------------------------------------------------------------------------------------- */

const DE_ARRIBA_ABAJO: readonly Altura[] = ['arriba', ...REFERENCIAS, 'suelo'];
const lugarDe = (altura: Altura): number => DE_ARRIBA_ABAJO.indexOf(altura);

const cadaUno = <T>(que: (argumento: Argumento) => T): Readonly<Record<Argumento, T>> => ({
  n: que('n'),
  c: que('c'),
  'mover-n': que('mover-n'),
  'mover-c': que('mover-c'),
  literal: que('literal'),
});
const ARRIBA: Bola = { en: 'arriba', quieta: false };

export const leVale = (
  { tipo, puestas }: Configuracion,
  argumento: Argumento,
  funcion: Referencia,
): boolean => puestas[funcion] && probar(argumento, tipo, funcion).cabe;

function bajar(estado: Estado, argumento: Argumento): Bola {
  const bola = estado.bolas[argumento];
  if (bola.quieta) return bola;
  const en = DE_ARRIBA_ABAJO[lugarDe(bola.en) + 1] ?? 'suelo';
  if (en === 'arriba' || en === 'suelo') return { en: 'suelo', quieta: true };
  return { en, quieta: leVale(estado, argumento, en) };
}

/** Al quitar una función caen los que estaban en ella. Al ponerla, los que la prefieren vuelven a caer desde arriba. */
function alCambiar(estado: Configuracion, bolas: Estado['bolas'], funcion: Referencia): Estado['bolas'] {
  return cadaUno((argumento) => {
    const bola = bolas[argumento];
    if (!estado.puestas[funcion]) return bola.en === funcion ? { ...bola, quieta: false } : bola;
    const yaHaPasado = lugarDe(bola.en) >= lugarDe(funcion);
    return yaHaPasado && leVale(estado, argumento, funcion) ? ARRIBA : bola;
  });
}

type SinCambios = Suceso extends infer Uno ? (Uno extends Suceso ? Omit<Uno, 'cambian'> : never) : never;

function pasar(estado: Estado, accion: Accion): { readonly estado: Estado; readonly suceso: SinCambios } {
  const { tipo, puestas, bolas } = estado;
  switch (accion.tipo) {
    case 'caer': {
      const caian = ARGUMENTOS.filter((uno) => !bolas[uno].quieta);
      if (caian.length === 0) return { estado, suceso: { tipo: 'todos-quietos', de: tipo } };
      const despues = { ...estado, bolas: cadaUno((uno) => bajar(estado, uno)) };
      const seQuedan = [...REFERENCIAS, 'suelo' as const].flatMap((en): readonly Grupo[] => {
        const son = caian.filter((uno) => despues.bolas[uno].quieta && despues.bolas[uno].en === en);
        return son.length === 0 ? [] : [{ en, son }];
      });
      const siguen = caian.filter((uno) => !despues.bolas[uno].quieta);
      return { estado: despues, suceso: { tipo: 'caen', seQuedan, siguen, de: tipo } };
    }
    case 'quitar-o-poner': {
      const { funcion } = accion;
      const puesta = !puestas[funcion];
      const cambiada: Configuracion = { tipo, puestas: { ...puestas, [funcion]: puesta } };
      const nuevas = alCambiar(cambiada, bolas, funcion);
      const seMueven = ARGUMENTOS.filter((uno) => nuevas[uno] !== bolas[uno]);
      return {
        estado: { ...cambiada, bolas: nuevas },
        suceso: { tipo: 'funcion', funcion, puesta, seMueven, de: tipo },
      };
    }
    case 'cambiar-de-tipo':
      return {
        estado: { ...estado, tipo: accion.a, bolas: cadaUno(() => ARRIBA) },
        suceso: { tipo: 'otro-tipo', de: accion.a },
      };
  }
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado: despues, suceso } = pasar(estado, accion);
  const cambian = TODAS.filter((id) => haCambiado(examinar(estado, id), examinar(despues, id)));
  return { estado: despues, sucesos: [{ ...suceso, cambian }] };
}

/* Lo que se cuenta ----------------------------------------------------------------------------------------- */

/** «`n`», «`n` y `c`», «`n`, `c` y `42`». */
function enLista(argumentos: readonly Argumento[], tipo: Tipo): string {
  const nombres = argumentos.map((uno) => `\`${comoSeEscribe(uno, tipo)}\``);
  const final = nombres.at(-1) ?? '';
  return nombres.length < 2 ? final : `${nombres.slice(0, -1).join(', ')} y ${final}`;
}
const funcionDe = (referencia: Referencia): string => `\`f(${referencia})\``;

function contarLaCaida({ seQuedan, siguen, de }: Extract<Suceso, { tipo: 'caen' }>): string {
  const partes = seQuedan.map(({ en, son }) => {
    const varios = son.length > 1;
    if (en !== 'suelo') return `En ${funcionDe(en)} se ${varios ? 'quedan' : 'queda'} ${enLista(son, de)}.`;
    return `Con ${enLista(son, de)} no compila, porque no ${varios ? 'les' : 'le'} vale ninguna.`;
  });
  if (siguen.length > 0)
    partes.push(`${enLista(siguen, de)} ${siguen.length > 1 ? 'siguen' : 'sigue'} cayendo.`);
  return partes.join(' ');
}

function contarLaFuncion({ funcion, puesta, seMueven, de }: Extract<Suceso, { tipo: 'funcion' }>): string {
  const varios = seMueven.length > 1;
  if (!puesta)
    return `${funcionDe(funcion)} ya no está. ${
      seMueven.length === 0
        ? 'No había nadie en ella, y no cambia nada.'
        : `${enLista(seMueven, de)}, que ${varios ? 'estaban' : 'estaba'} ahí, ${varios ? 'tienen' : 'tiene'} que buscar otra.`
    }`;
  return `Ahora está también ${funcionDe(funcion)}. ${
    seMueven.length === 0
      ? 'A nadie le hace falta.'
      : `A ${enLista(seMueven, de)} le${varios ? 's' : ''} va mejor que donde ${varios ? 'estaban' : 'estaba'}, y ${varios ? 'vuelven' : 'vuelve'} a caer.`
  }`;
}

function narrar(suceso: Suceso): Narracion {
  const piezas = suceso.cambian;
  switch (suceso.tipo) {
    case 'caen':
      return { texto: contarLaCaida(suceso), piezas };
    case 'funcion':
      return { texto: contarLaFuncion(suceso), piezas };
    case 'otro-tipo':
      return {
        texto: `Ahora \`n\` y \`c\` son de tipo \`${suceso.de}\`, y las funciones siguen pidiendo un \`int\`. Se empieza otra vez.`,
        piezas,
      };
    case 'todos-quietos':
      return { texto: 'Cada uno está ya en su sitio.' };
  }
}

function describir(accion: Accion, { puestas }: Estado): string {
  switch (accion.tipo) {
    case 'caer':
      return 'Baja un piso cada uno que no tenga sitio';
    case 'quitar-o-poner':
      return `${puestas[accion.funcion] ? 'Quita' : 'Pon'} ${funcionDe(accion.funcion)}`;
    case 'cambiar-de-tipo':
      return `Que \`n\` y \`c\` sean de tipo \`${accion.a}\``;
  }
}

/* Lo que se examina ------------------------------------------------------------------------------------------ */

export const idDeFuncion = (referencia: Referencia): IdPieza => `funcion-${REFERENCIAS.indexOf(referencia)}`;
export const idDeArgumento = (argumento: Argumento): IdPieza => `argumento-${argumento}`;
export const idDeCelda = (referencia: Referencia, argumento: Argumento): IdPieza =>
  `${idDeFuncion(referencia)}/${argumento}`;
const CELDAS = REFERENCIAS.flatMap((referencia) =>
  ARGUMENTOS.map((argumento) => ({ id: idDeCelda(referencia, argumento), referencia, argumento })),
);
const TODAS: readonly IdPieza[] = [
  'tipo',
  ...REFERENCIAS.map(idDeFuncion),
  ...ARGUMENTOS.map(idDeArgumento),
  ...CELDAS.map(({ id }) => id),
];

const enUnaFuncion = ({ bolas }: Pick<Estado, 'bolas'>, argumento: Argumento): Referencia | null => {
  const { en } = bolas[argumento];
  return en === 'arriba' || en === 'suelo' ? null : en;
};

/** «un lvalue», «un rvalue `const`». */
export const queEs = (argumento: Argumento): string =>
  `un ${CLASES[argumento].lvalue ? 'lvalue' : 'rvalue'}${CLASES[argumento].constante ? ' `const`' : ''}`;

function examinarArgumento(estado: Estado, argumento: Argumento): PiezaViva {
  const { en, quieta } = estado.bolas[argumento];
  const esta = enUnaFuncion(estado, argumento);
  return {
    id: idDeArgumento(argumento),
    padre: esta === null ? null : idDeCelda(esta, argumento),
    nombre: `\`f(${comoSeEscribe(argumento, estado.tipo)})\``,
    valor:
      en === 'suelo' ? 'no compila' : quieta && esta !== null ? `en ${funcionDe(esta)}` : 'buscando función',
    explicacion: `Lo que se le da es ${queEs(argumento)}${estado.tipo === 'double' ? ' de tipo `double`' : ''}. Se queda en la primera función que le valga, de arriba abajo.`,
    termino: 'resolucion-de-sobrecarga',
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { tipo, puestas } = estado;
  if (id === 'tipo')
    return {
      id,
      padre: null,
      nombre: 'El tipo de `n` y de `c`',
      valor: `\`${tipo}\``,
      explicacion:
        tipo === 'int'
          ? 'El mismo que piden las cuatro funciones.'
          : 'No es el que piden las funciones. Hay que hacer un `int` con él antes de ligarlo.',
      partes: [],
      relaciones: [],
    };
  const referencia = REFERENCIAS.find((una) => idDeFuncion(una) === id);
  if (referencia !== undefined)
    return {
      id,
      padre: null,
      nombre: funcionDe(referencia),
      valor: puestas[referencia] ? 'puesta' : 'quitada',
      explicacion:
        'Las cuatro se llaman igual y solo cambia lo que reciben. Cuanto más arriba, más se fija en lo que se le da.',
      termino: 'referencia',
      partes: ARGUMENTOS.map((argumento) => idDeCelda(referencia, argumento)),
      relaciones: [],
    };
  const argumento = ARGUMENTOS.find((uno) => idDeArgumento(uno) === id);
  if (argumento !== undefined) return examinarArgumento(estado, argumento);
  const celda = CELDAS.find((una) => una.id === id);
  if (celda === undefined) return null;
  const { cabe, porque } = probar(celda.argumento, tipo, celda.referencia);
  return {
    id,
    padre: idDeFuncion(celda.referencia),
    nombre: `Una \`${celda.referencia}\` con \`${comoSeEscribe(celda.argumento, tipo)}\``,
    valor: cabe ? 'se liga' : 'no se liga',
    explicacion: porque,
    partes:
      enUnaFuncion(estado, celda.argumento) === celda.referencia ? [idDeArgumento(celda.argumento)] : [],
    relaciones: [],
  };
}

/** Dónde acabaría un argumento si se le dejara caer desde arriba. */
export const elegida = (configuracion: Configuracion, argumento: Argumento): Referencia | 'suelo' =>
  REFERENCIAS.find((funcion) => leVale(configuracion, argumento, funcion)) ?? 'suelo';

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tabla-de-ligaduras',
  iniciar: ({ tipo, puestas }) => ({ tipo, puestas, bolas: cadaUno(() => ARRIBA) }),
  reducir,
  siguiente: ({ bolas }) => (ARGUMENTOS.every((uno) => bolas[uno].quieta) ? null : { tipo: 'caer' }),
  describir,
  narrar,
  piezas: (estado) => [
    'tipo',
    ...REFERENCIAS.map(idDeFuncion),
    ...ARGUMENTOS.filter((uno) => enUnaFuncion(estado, uno) === null).map(idDeArgumento),
  ],
  examinar,
  invariantes: [
    {
      nombre: 'quien se ha quedado está en la primera función que le vale',
      seCumple: (estado) =>
        ARGUMENTOS.every((uno) => {
          const { en, quieta } = estado.bolas[uno];
          return !quieta || en === elegida(estado, uno);
        }),
    },
    {
      nombre: 'nadie pasa de largo por una función que le vale',
      seCumple: (estado) =>
        ARGUMENTOS.every((uno) => {
          const { en, quieta } = estado.bolas[uno];
          return quieta || lugarDe(en) < lugarDe(elegida(estado, uno));
        }),
    },
  ],
};
