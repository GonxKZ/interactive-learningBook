/** Todo lo que se puede señalar en el instrumento, y qué contesta cada cosa. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { LINEAS, PAGINA, PISOS, RAIZ, cubreUnaLinea, lineaDe, lineaEnLaDeEncima, tablaDe } from './arbol.ts';
import type { Piso, Tabla } from './arbol.ts';
import type { Estado } from './estado.ts';
import { SIGLAS, cuantas, direccion, tamano } from './textos.ts';

export const idDeTabla = ({ piso, cual }: Tabla): string => `tabla-${piso}-${cual}`;
export const idDePagina = (pagina: number): string => `pagina-${pagina}`;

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
      lleva: `una ${SIGLAS[otra.piso]}`,
    }));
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
    padre: null,
    nombre: tabla.piso === RAIZ ? 'La PML4' : `Una ${SIGLAS[tabla.piso]}`,
    valor: `${cuantas(lineas.length, 'línea ocupada', 'líneas ocupadas')} de 512`,
    explicacion: QUE_ES[tabla.piso],
    cifras: [
      { nombre: 'Ocupa', valor: '4 KiB', categoria: 'implementacion', cita: INTEL },
      { nombre: 'Cubre', valor: tamano(cubreUnaLinea(tabla.piso) * LINEAS), categoria: 'implementacion' },
    ],
    termino: 'tabla-de-paginas',
    partes: lineas.map(({ linea }) => `${id}/linea-${linea}`),
    relaciones: [],
  };
}

function examinarLinea(estado: Estado, tabla: Tabla, id: string): PiezaViva | null {
  const padre = idDeTabla(tabla);
  const encontrada = lineasDe(estado, tabla).find(({ linea }) => `${padre}/linea-${linea}` === id);
  if (encontrada === undefined) return null;
  const { linea, hacia, lleva } = encontrada;
  return {
    id,
    padre,
    nombre: `La línea ${linea} de la ${SIGLAS[tabla.piso]}`,
    valor: `Lleva a ${lleva}`,
    explicacion: `Se encarga de ${tamano(cubreUnaLinea(tabla.piso))} de direcciones. Si estuviera vacía, todo eso se daría por vacío sin gastar nada más.`,
    termino: 'entrada-de-tabla-de-paginas',
    partes: [],
    relaciones: [{ tipo: 'apunta', hacia, explicacion: 'Con la dirección física en la que empieza.' }],
  };
}

function examinarPagina(pagina: number): PiezaViva {
  const [primera, segunda, tercera, cuarta] = [3, 2, 1, 0].map((piso) =>
    lineaDe(pagina, PISOS.find((otro) => otro === piso) ?? 0),
  );
  return {
    id: idDePagina(pagina),
    padre: null,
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

export const piezas = ({ tablas, paginas }: Estado): readonly string[] => [
  'cuentas',
  ...tablas.map(idDeTabla),
  ...paginas.map(idDePagina),
];

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'cuentas') return examinarCuentas(estado);
  const pagina = estado.paginas.find((otra) => idDePagina(otra) === id);
  if (pagina !== undefined) return examinarPagina(pagina);
  const [deTabla] = id.split('/');
  const tabla = estado.tablas.find((otra) => idDeTabla(otra) === deTabla);
  if (tabla === undefined) return null;
  return id === deTabla ? examinarTabla(estado, tabla) : examinarLinea(estado, tabla, id);
}
