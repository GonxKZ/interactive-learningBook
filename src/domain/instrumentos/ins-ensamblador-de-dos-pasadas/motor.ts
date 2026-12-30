/** Las dos pasadas y la carga, línea a línea. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { CELDAS } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { apuntar, esFallo, recolocar, traducir } from './ensamblador.ts';
import type { Fallo, Simbolo, Traducida } from './ensamblador.ts';
import { examinar } from './piezas.ts';

export interface Configuracion {
  /** Una línea por celda. */
  readonly lineas: readonly string[];
  /** En qué celda se carga lo ensamblado. Sin ella, se acaba al terminar la segunda pasada. */
  readonly base?: number;
}

export type Fase = 'primera' | 'segunda' | 'carga' | 'lista';

export interface Estado {
  readonly lineas: readonly string[];
  readonly base: number | null;
  readonly fase: Fase;
  /** La línea que toca, o la celda si se está cargando. */
  readonly cursor: number;
  readonly tabla: readonly Simbolo[];
  readonly traducidas: readonly Traducida[];
  readonly cargadas: readonly number[];
  readonly fallo: Fallo | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'inserta'; readonly linea: number; readonly texto: string }
  | { readonly tipo: 'quita'; readonly linea: number };

/** Las piezas que han cambiado con lo que ha ocurrido. */
interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({ readonly tipo: 'apunta'; readonly linea: number; readonly simbolo: Simbolo } & ConPiezas)
  | { readonly tipo: 'pasa'; readonly linea: number }
  | ({
      readonly tipo: 'traduce';
      readonly linea: number;
      readonly texto: string;
      readonly traducida: Traducida;
    } & ConPiezas)
  | ({
      readonly tipo: 'carga';
      readonly celda: number;
      readonly traducida: Traducida;
      readonly base: number;
    } & ConPiezas)
  | { readonly tipo: 'falla'; readonly linea: number; readonly texto: string; readonly fallo: Fallo }
  | ({ readonly tipo: 'cambia-el-texto'; readonly cuantas: number } & ConPiezas)
  | { readonly tipo: 'ya-esta' | 'no-hay-linea' };

const empezar = (lineas: readonly string[], base: number | null): Estado => ({
  lineas,
  base,
  fase: lineas.length === 0 ? 'lista' : 'primera',
  cursor: 0,
  tabla: [],
  traducidas: [],
  cargadas: [],
  fallo: null,
});

const DESPUES = { primera: 'segunda', segunda: 'carga', carga: 'lista', lista: 'lista' } as const;

/** Pasa a la línea siguiente o, si era la última, a la fase siguiente. */
function avanzar(estado: Estado): Estado {
  const { cursor, fase, lineas, base } = estado;
  if (cursor + 1 < lineas.length) return { ...estado, cursor: cursor + 1 };
  const despues = DESPUES[fase];
  return { ...estado, cursor: 0, fase: despues === 'carga' && base === null ? 'lista' : despues };
}

const todas = ({ lineas, tabla, traducidas, cargadas, base }: Estado): readonly IdPieza[] => [
  'texto',
  'tabla',
  'salida',
  'memoria',
  ...lineas.map((_, linea): IdPieza => `texto/linea-${linea}`),
  ...tabla.map(({ nombre }): IdPieza => `tabla/${nombre}`),
  ...traducidas.map((_, lugar): IdPieza => `salida/numero-${lugar}`),
  ...cargadas.map((_, lugar): IdPieza => `memoria/celda-${(base ?? 0) + lugar}`),
];

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(antes), ...todas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function fallar(estado: Estado, fallo: Fallo): Transicion<Estado, Suceso> {
  const { cursor: linea, lineas } = estado;
  return {
    estado: { ...estado, fallo },
    sucesos: [{ tipo: 'falla', linea, texto: lineas[linea] ?? '', fallo }],
  };
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const { fase, cursor: linea, lineas, tabla, traducidas, cargadas, base, fallo } = estado;
  if (fase === 'lista' || fallo !== null) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const texto = lineas[linea] ?? '';
  if (fase === 'primera') {
    const despues = apuntar(tabla, texto, linea);
    if (esFallo(despues)) return fallar(estado, despues);
    const simbolo = despues.at(-1);
    const siguiente = avanzar({ ...estado, tabla: despues });
    return {
      estado: siguiente,
      sucesos:
        despues === tabla || simbolo === undefined
          ? [{ tipo: 'pasa', linea }]
          : [{ tipo: 'apunta', linea, simbolo, piezas: cambiadas(estado, siguiente) }],
    };
  }
  if (fase === 'segunda') {
    const traducida = traducir(tabla, texto);
    if (esFallo(traducida)) return fallar(estado, traducida);
    const siguiente = avanzar({ ...estado, traducidas: [...traducidas, traducida] });
    return {
      estado: siguiente,
      sucesos: [{ tipo: 'traduce', linea, texto, traducida, piezas: cambiadas(estado, siguiente) }],
    };
  }
  const traducida = traducidas[linea] ?? { numero: 0, marca: false };
  const desde = base ?? 0;
  if (desde + linea >= CELDAS) return fallar(estado, { tipo: 'no-cabe' });
  const siguiente = avanzar({ ...estado, cargadas: [...cargadas, recolocar(traducida, desde)] });
  const piezas = cambiadas(estado, siguiente);
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'carga', celda: desde + linea, traducida, base: desde, piezas }],
  };
}

/** Sin los dos signos que el libro lee como marcas de su propio texto. */
const limpio = (texto: string): string => texto.replaceAll(/[`\\]/gu, '').trim();

function editar(estado: Estado, lineas: readonly string[]): Transicion<Estado, Suceso> {
  const siguiente = empezar(lineas, estado.base);
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'cambia-el-texto', cuantas: lineas.length, piezas: cambiadas(estado, siguiente) }],
  };
}

const existe = ({ lineas }: Estado, linea: number, ultima: number): boolean =>
  Number.isInteger(linea) && linea >= 0 && linea <= lineas.length + ultima;

const enCodigo = (texto: string): string => (texto === '' ? 'una línea vacía' : `\`${texto}\``);

const lineaDe = (linea: number): IdPieza => `texto/linea-${linea}`;

function contarFallo(linea: number, texto: string, fallo: Fallo): string {
  switch (fallo.tipo) {
    case 'no-se-entiende':
      return `En la línea ${linea} ${texto === '' ? 'no hay nada' : `pone \`${texto}\``}, que no es una orden ni un número de los que caben en una celda.`;
    case 'repetida':
      return `El nombre «${fallo.nombre}» ya estaba en la tabla, y no puede ser el de dos celdas.`;
    case 'sin-etiqueta':
      return `La línea ${linea} nombra a «${fallo.nombre}», y ese nombre no es la etiqueta de ninguna línea.`;
    case 'no-cabe':
      return `La memoria se acaba en la celda ${CELDAS - 1}, y el programa sigue.`;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-ensamblador-de-dos-pasadas',
  iniciar: ({ lineas, base }) =>
    empezar(lineas, base === undefined ? null : Math.min(CELDAS - 1, Math.max(0, Math.trunc(base)))),
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'inserta':
        return existe(estado, accion.linea, 0)
          ? editar(estado, estado.lineas.toSpliced(accion.linea, 0, limpio(accion.texto)))
          : { estado, sucesos: [{ tipo: 'no-hay-linea' }] };
      case 'quita':
        return existe(estado, accion.linea, -1)
          ? editar(estado, estado.lineas.toSpliced(accion.linea, 1))
          : { estado, sucesos: [{ tipo: 'no-hay-linea' }] };
    }
  },
  siguiente: ({ fase, fallo }) => (fase === 'lista' || fallo !== null ? null : { tipo: 'sigue' }),
  describir: (accion, { fase, cursor, lineas }) => {
    if (accion.tipo === 'inserta')
      return `Mete ${enCodigo(limpio(accion.texto))} en el lugar ${accion.linea}`;
    if (accion.tipo === 'quita') return `Quita la línea ${accion.linea}`;
    const texto = lineas[cursor] ?? '';
    if (fase === 'primera') return `Primera pasada, línea ${cursor}: ${enCodigo(texto)}`;
    if (fase === 'segunda') return `Segunda pasada, línea ${cursor}: ${enCodigo(texto)}`;
    return fase === 'carga' ? `Carga el número ${cursor}` : 'No queda nada por hacer';
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'apunta': {
        const { nombre, celda } = suceso.simbolo;
        return {
          texto: `La línea ${suceso.linea} se llama «${nombre}», y a la tabla va que «${nombre}» es la celda ${celda}.`,
          piezas: suceso.piezas,
        };
      }
      case 'pasa':
        return {
          texto: `La línea ${suceso.linea} no tiene etiqueta. Ocupa una celda y se sigue.`,
          piezas: [lineaDe(suceso.linea)],
        };
      case 'traduce': {
        const { texto, traducida, piezas } = suceso;
        return {
          texto: traducida.marca
            ? `De \`${texto}\` sale un ${traducida.numero}. Lleva una dirección dentro, y se marca.`
            : `De \`${texto}\` sale un ${traducida.numero}. No lleva ninguna dirección, y va sin marca.`,
          piezas,
        };
      }
      case 'carga': {
        const { traducida, base, celda, piezas } = suceso;
        return {
          texto: traducida.marca
            ? `El ${traducida.numero} tiene marca. Se le suma ${base}, y a la celda ${celda} va un ${recolocar(traducida, base)}.`
            : `El ${traducida.numero} no tiene marca, y a la celda ${celda} va tal cual.`,
          piezas,
        };
      }
      case 'falla':
        return {
          texto: contarFallo(suceso.linea, suceso.texto, suceso.fallo),
          piezas: [lineaDe(suceso.linea)],
        };
      case 'cambia-el-texto':
        return {
          texto: `El texto tiene ahora ${suceso.cuantas} líneas, y se vuelve a ensamblar desde el principio.`,
          piezas: suceso.piezas,
        };
      case 'ya-esta':
        return { texto: 'No queda nada por hacer con este texto.' };
      case 'no-hay-linea':
        return { texto: 'El texto no tiene esa línea.' };
    }
  },
  piezas: ({ base }) =>
    base === null ? ['texto', 'tabla', 'salida'] : ['texto', 'tabla', 'salida', 'memoria'],
  examinar,
  invariantes: [
    {
      nombre: 'cada línea ocupa una celda',
      seCumple: ({ lineas, traducidas, cargadas }) =>
        traducidas.length <= lineas.length && cargadas.length <= traducidas.length,
    },
    {
      nombre: 'ningún nombre señala dos celdas',
      seCumple: ({ tabla }) => new Set(tabla.map(({ nombre }) => nombre)).size === tabla.length,
    },
    {
      nombre: 'al cargar solo cambian los números con marca',
      seCumple: ({ traducidas, cargadas, base }) =>
        cargadas.every((cargada, lugar) => {
          const traducida = traducidas[lugar];
          return traducida !== undefined && cargada - traducida.numero === (traducida.marca ? base : 0);
        }),
    },
  ],
};
