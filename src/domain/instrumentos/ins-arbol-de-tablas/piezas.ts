/** Todo lo que se puede señalar en el instrumento, y qué contesta cada cosa. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  LINEAS,
  PAGINA,
  PISOS,
  RAIZ,
  cubreUnaLinea,
  existe,
  lineaDe,
  lineaEnLaDeEncima,
  tablaDe,
} from './arbol.ts';
import type { Piso, Tabla } from './arbol.ts';
import type { Estado, Tarea } from './estado.ts';
import {
  LAS_PAGINAS,
  LA_QUE_ENTRA,
  idDeLinea,
  idDeNumero,
  idDePagina,
  idDePiso,
  idDeTabla,
} from './identificadores.ts';
import { SIGLAS, cuantas, direccion, nombreDeTabla, tamano } from './textos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

const INTEL = { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.5.4' } as const;

/** 2³⁶ líneas de 8 bytes, en páginas. */
const LISTA_ENTERA = (2 ** 36 * 8) / PAGINA;

function examinarCuentas({ paginas, tablas }: Estado): PiezaViva {
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Lo que cuesta',
    valor: `${tamano(tablas.length)} de tablas para ${tamano(paginas.length)} de datos`,
    explicacion:
      'Cada tabla ocupa una página entera, tenga una línea escrita o las 512. Cuanto más juntas están las páginas, mejor se aprovechan.',
    cifras: [
      { nombre: 'Datos', valor: tamano(paginas.length), categoria: 'implementacion' },
      { nombre: 'Tablas', valor: tamano(tablas.length), categoria: 'implementacion' },
      {
        nombre: 'Una lista sin cortar',
        valor: tamano(LISTA_ENTERA),
        categoria: 'implementacion',
        matiz: 'con 48 bits y 8 bytes por línea, estén o no vacías',
      },
    ],
    partes: [],
    relaciones: [],
  };
}

/** Lo que cuelga de una tabla, con la línea que lo lleva. */
function lineasDe(estado: Estado, tabla: Tabla): readonly { linea: number; hacia: string; lleva: string }[] {
  if (tabla.piso === 0) {
    return estado.paginas
      .filter((pagina) => tablaDe(pagina, 0).cual === tabla.cual)
      .map((pagina) => ({
        linea: lineaDe(pagina, 0),
        hacia: idDePagina(pagina),
        lleva: `la página ${direccion(pagina)}`,
      }));
  }
  return estado.tablas
    .filter(({ piso, cual }) => piso === tabla.piso - 1 && Math.floor(cual / LINEAS) === tabla.cual)
    .map((otra) => ({
      linea: lineaEnLaDeEncima(otra),
      hacia: idDeTabla(otra),
      lleva: nombreDeTabla(otra),
    }));
}

const delPiso = ({ tablas }: Estado, piso: Piso): readonly Tabla[] =>
  tablas.filter((tabla) => tabla.piso === piso);

/** Las de un piso, juntas. Es lo que se toca cuando son tantas que de cada una solo asoma el borde. */
function examinarPiso(estado: Estado, piso: Piso): PiezaViva | null {
  const suyas = delPiso(estado, piso);
  if (suyas.length < 2) return null;
  const ocupadas = suyas.reduce((suma, tabla) => suma + lineasDe(estado, tabla).length, 0);
  const caben = numeroEscrito(suyas.length * LINEAS);
  return {
    id: idDePiso(piso),
    padre: null,
    nombre: `Las ${suyas.length} ${SIGLAS[piso]}`,
    valor: `${tamano(suyas.length)} entre todas`,
    explicacion: `Cada una ocupa 4 KiB, esté llena o casi vacía. Entre todas caben ${caben} líneas, y hay ${numeroEscrito(ocupadas)} ${ocupadas === 1 ? 'ocupada' : 'ocupadas'}.`,
    termino: 'tabla-de-paginas',
    partes: suyas.map(idDeTabla),
    relaciones: [],
  };
}

function examinarPaginas({ paginas }: Estado): PiezaViva | null {
  const [primera, ultima] = [paginas[0], paginas.at(-1)];
  if (primera === undefined || ultima === undefined || primera === ultima) return null;
  return {
    id: LAS_PAGINAS,
    padre: null,
    nombre: `Las ${paginas.length} páginas`,
    valor: `${tamano(paginas.length)} de datos`,
    explicacion: `Son los datos del programa, por orden de dirección. De la primera a la última hay ${tamano(ultima - primera)}.`,
    termino: 'pagina',
    partes: paginas.map(idDePagina),
    relaciones: [],
  };
}

const QUE_ES: Readonly<Record<Piso, string>> = {
  3: 'La primera tabla. La tiene todo proceso, aunque no use ninguna página, y a ella lleva el registro CR3.',
  2: 'La segunda tabla del camino. Existe porque se usa alguna dirección de los 512 GiB que cubre.',
  1: 'La tercera tabla del camino. Existe porque se usa alguna dirección del GiB que cubre.',
  0: 'La última tabla. Sus líneas llevan a las páginas del programa, y con las 512 llenas cubre 2 MiB.',
};

function examinarTabla(estado: Estado, tabla: Tabla): PiezaViva {
  const id = idDeTabla(tabla);
  const lineas = lineasDe(estado, tabla);
  return {
    id,
    padre: delPiso(estado, tabla.piso).length > 1 ? idDePiso(tabla.piso) : null,
    nombre: conMayuscula(nombreDeTabla(tabla)),
    valor: `${cuantas(lineas.length, 'línea ocupada', 'líneas ocupadas')} de 512`,
    explicacion: QUE_ES[tabla.piso],
    cifras: [
      { nombre: 'Ocupa', valor: '4 KiB', categoria: 'implementacion', cita: INTEL },
      { nombre: 'Cubre', valor: tamano(cubreUnaLinea(tabla.piso) * LINEAS), categoria: 'implementacion' },
    ],
    termino: 'tabla-de-paginas',
    partes: lineas.map(({ linea }) => idDeLinea(tabla, linea)),
    relaciones: [],
  };
}

function examinarLinea(estado: Estado, tabla: Tabla, id: string): PiezaViva | null {
  const padre = idDeTabla(tabla);
  const encontrada = lineasDe(estado, tabla).find(({ linea }) => idDeLinea(tabla, linea) === id);
  if (encontrada === undefined) return null;
  const { linea, hacia, lleva } = encontrada;
  return {
    id,
    padre,
    nombre: `La línea ${linea} de ${nombreDeTabla(tabla)}`,
    valor: `Lleva a ${lleva}`,
    explicacion: `Se encarga de ${tamano(cubreUnaLinea(tabla.piso))} de direcciones. Si estuviera vacía, todo eso se daría por vacío sin gastar nada más.`,
    termino: 'entrada-de-tabla-de-paginas',
    partes: [],
    relaciones: [{ tipo: 'apunta', hacia, explicacion: 'Con la dirección física en la que empieza.' }],
  };
}

function examinarPagina({ paginas }: Estado, pagina: number): PiezaViva {
  const [primera, segunda, tercera, cuarta] = [3, 2, 1, 0].map((piso) =>
    lineaDe(pagina, PISOS.find((otro) => otro === piso) ?? 0),
  );
  return {
    id: idDePagina(pagina),
    padre: paginas.length > 1 ? LAS_PAGINAS : null,
    nombre: `La página ${direccion(pagina)}`,
    valor: `líneas ${primera ?? 0}, ${segunda ?? 0}, ${tercera ?? 0} y ${cuarta ?? 0}`,
    explicacion:
      'Son los datos del programa. Los cuatro números salen de su dirección y dicen qué línea hay que leer en cada tabla para llegar a ella.',
    cifras: [{ nombre: 'Ocupa', valor: '4 KiB', categoria: 'implementacion' }],
    termino: 'pagina',
    partes: [],
    relaciones: [
      {
        tipo: 'necesita',
        hacia: idDeTabla(tablaDe(pagina, 0)),
        explicacion: 'Sin esa tabla no habría dónde apuntar en qué marco está.',
      },
    ],
  };
}

function examinarLaQueEntra({ pagina, piso }: Tarea): PiezaViva {
  const linea = lineaDe(pagina, piso);
  return {
    id: LA_QUE_ENTRA,
    padre: null,
    nombre: `La página ${direccion(pagina)}, a medio poner`,
    valor:
      piso === 0
        ? `toca apuntarla en la línea ${linea} de la PT`
        : `toca mirar la línea ${linea} de la ${SIGLAS[piso]}`,
    explicacion:
      'Su dirección se parte en cuatro números, uno por piso. Cada uno dice qué línea hay que mirar en la tabla de ese piso.',
    partes: PISOS.toReversed().map(idDeNumero),
    relaciones: [],
  };
}

/** Qué bits de la dirección forman el número de un piso. */
const bitsDe = (piso: Piso): string => {
  const primero = Math.log2(PAGINA) + Math.log2(LINEAS) * piso;
  return `del ${primero + Math.log2(LINEAS) - 1} al ${primero}`;
};

function examinarNumero({ tablas }: Estado, { pagina, piso: actual }: Tarea, piso: Piso): PiezaViva {
  const linea = lineaDe(pagina, piso);
  const tabla = tablaDe(pagina, piso);
  const falta = piso === actual ? 'el que toca ahora' : piso > actual ? 'ya usado' : 'sin usar todavía';
  return {
    id: idDeNumero(piso),
    padre: LA_QUE_ENTRA,
    nombre: `El número de la ${SIGLAS[piso]}`,
    valor: `${linea}, ${falta}`,
    explicacion: `Son los bits ${bitsDe(piso)} de la dirección. Otra página con el mismo número aquí${
      piso === RAIZ ? '' : ' y en los pisos de encima'
    } pasa por esta misma línea.`,
    partes: [],
    relaciones: existe(tablas, tabla)
      ? [{ tipo: 'apunta', hacia: idDeTabla(tabla), explicacion: 'Dice qué línea mirar en esta tabla.' }]
      : [],
  };
}

export const piezas = (estado: Estado): readonly string[] => [
  'cuentas',
  ...(estado.tarea === null ? [] : [LA_QUE_ENTRA]),
  ...PISOS.toReversed().flatMap((piso) => {
    const suyas = delPiso(estado, piso);
    return suyas.length > 1 ? [idDePiso(piso)] : suyas.map(idDeTabla);
  }),
  ...(estado.paginas.length > 1 ? [LAS_PAGINAS] : estado.paginas.map(idDePagina)),
];

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'cuentas') return examinarCuentas(estado);
  if (id === LAS_PAGINAS) return examinarPaginas(estado);
  const juntas = PISOS.find((uno) => idDePiso(uno) === id);
  if (juntas !== undefined) return examinarPiso(estado, juntas);
  if (estado.tarea !== null) {
    if (id === LA_QUE_ENTRA) return examinarLaQueEntra(estado.tarea);
    const piso = PISOS.find((uno) => idDeNumero(uno) === id);
    if (piso !== undefined) return examinarNumero(estado, estado.tarea, piso);
  }
  const pagina = estado.paginas.find((otra) => idDePagina(otra) === id);
  if (pagina !== undefined) return examinarPagina(estado, pagina);
  const [deTabla] = id.split('/');
  const tabla = estado.tablas.find((otra) => idDeTabla(otra) === deTabla);
  if (tabla === undefined) return null;
  return id === deTabla ? examinarTabla(estado, tabla) : examinarLinea(estado, tabla, id);
}
