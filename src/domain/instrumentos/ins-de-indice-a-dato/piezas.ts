/** Lo que el lector puede señalar: la rejilla y sus bloques, las casillas, los hilos que sobran y la memoria. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuentaDe, esLista, lugarDe, quienEscribe, rejillaDe, repartoDe, trozosDe } from './motor.ts';
import type { Configuracion, Estado, Par } from './motor.ts';
import { cuantos, nombreDe } from './relato.ts';

export const piezas = ({ configuracion }: Estado): readonly IdPieza[] => [
  'rejilla',
  'datos',
  'sobran',
  ...(configuracion.casilla === null ? [] : ['casilla']),
  ...(esLista(configuracion) ? [] : ['memoria']),
];

const conComa = (n: number): string => String(Math.round(n * 1000) / 1000).replace('.', ',');
const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
const par = ([x, y]: Par): string => `(${String(x)}, ${String(y)})`;

/** De dónde salen los bloques que se lanzan. */
function porQueTantos(configuracion: Configuracion): string {
  const { datos, bloque, redondea } = configuracion;
  const [ancho, alto] = rejillaDe(configuracion);
  const division = (eje: 0 | 1): string =>
    `${String(datos[eje])} entre ${String(bloque[eje])} son ${conComa(datos[eje] / bloque[eje])}`;
  if (esLista(configuracion)) {
    if (!redondea)
      return `${division(0)}. La división entre enteros tira lo que sobra, y se lanzan ${String(ancho)}.`;
    const conMas = datos[0] + bloque[0] - 1;
    return `${String(datos[0])} más ${String(bloque[0] - 1)} son ${String(conMas)}, y entre ${String(bloque[0])}, ${conComa(conMas / bloque[0])}. Al tirar lo que sobra quedan ${String(ancho)}, los que hacen falta.`;
  }
  const justas = datos.every((n, eje) => n % (bloque[eje] ?? 1) === 0);
  return `${division(0)}, y ${division(1)}. ${justas ? 'Salen justos' : 'Redondeando hacia arriba salen'} ${String(ancho)} a lo ancho y ${String(alto)} a lo alto.`;
}

function rejilla({ configuracion, orden, hechos }: Estado): PiezaViva {
  return {
    id: 'rejilla',
    padre: null,
    nombre: 'La rejilla',
    valor: `${String(hechos)} de ${cuantos(orden.length, 'bloque', 'bloques')}`,
    explicacion: porQueTantos(configuracion),
    partes: orden.toSorted((uno, otro) => uno - otro).map((numero) => `bloque/${String(numero)}`),
    relaciones: [],
  };
}

/** Los números que le tocan a un bloque en un eje, y dónde acaba la tabla si se sale. */
function tramo(eje: 0 | 1, numero: number, configuracion: Configuracion) {
  const { datos, bloque } = configuracion;
  const desde = lugarDe(numero, configuracion)[eje] * bloque[eje];
  const hasta = desde + bloque[eje] - 1;
  return { desde, hasta, ultimo: datos[eje] - 1, seSale: hasta > datos[eje] - 1 };
}

function bloque(estado: Estado, numero: number): PiezaViva {
  const { configuracion, orden, hechos } = estado;
  const enLista = esLista(configuracion);
  const { trabajan, sobran } = repartoDe(numero, configuracion);
  const [x, y] = [tramo(0, numero, configuracion), tramo(1, numero, configuracion)];
  const [columnas, filas] = [
    `las columnas de la ${String(x.desde)} a la ${String(x.hasta)}`,
    `las filas de la ${String(y.desde)} a la ${String(y.hasta)}`,
  ];
  const toca = enLista
    ? `los números del ${String(x.desde)} al ${String(x.hasta)}`
    : `${columnas} y ${filas}`;
  const fines = [
    ...(x.seSale ? [`en ${enLista ? 'el' : 'la columna'} ${String(x.ultimo)}`] : []),
    ...(y.seSale && !enLista ? [`en la fila ${String(y.ultimo)}`] : []),
  ];
  const acaba = fines.length === 0 ? '' : ` La ${enLista ? 'lista' : 'tabla'} acaba ${fines.join(' y ')}.`;
  return {
    id: `bloque/${String(numero)}`,
    padre: 'rejilla',
    nombre: conMayuscula(nombreDe(lugarDe(numero, configuracion), enLista)),
    valor: orden.indexOf(numero) < hechos ? `escriben ${String(trabajan)} de sus hilos` : 'fuera, esperando',
    explicacion: `Le tocan ${toca}.${acaba}`,
    cifras: [
      { nombre: 'Hilos con trabajo', valor: String(trabajan), categoria: 'ilustracion' },
      { nombre: 'Hilos que sobran', valor: String(sobran), categoria: 'ilustracion' },
    ],
    partes: [],
    relaciones: [],
  };
}

function datos(estado: Estado): PiezaViva {
  const { configuracion, orden, hechos } = estado;
  const enLista = esLista(configuracion);
  const todas = configuracion.datos[0] * configuracion.datos[1];
  const { escritas } = cuentaDe(estado);
  const quedan = todas - escritas;
  const nadie = `${quedan === 1 ? 'Queda uno' : `Quedan ${String(quedan)}`} sin hilo, y nadie avisa.`;
  return {
    id: 'datos',
    padre: null,
    nombre: enLista ? 'Números escritos' : 'Casillas escritas',
    valor: `${String(escritas)} de ${String(todas)}`,
    explicacion:
      hechos === orden.length && quedan > 0
        ? `Ya no va a entrar ningún bloque más. ${nadie}`
        : `${enLista ? 'Cada uno lo' : 'Cada una la'} escribe un hilo, y solo uno.`,
    partes: [],
    relaciones: [],
  };
}

function sobran(estado: Estado): PiezaViva {
  const { configuracion, hechos } = estado;
  const enLista = esLista(configuracion);
  const hilos = hechos * configuracion.bloque[0] * configuracion.bloque[1];
  const cuenta = cuentaDe(estado);
  return {
    id: 'sobran',
    padre: null,
    nombre: 'Hilos que sobran',
    valor: `${String(cuenta.sobran)} de ${String(hilos)}`,
    explicacion:
      cuenta.sobran === 0
        ? `Todos los que han entrado tienen ${enLista ? 'número' : 'casilla'}.`
        : `Les ${enLista ? 'toca un número' : 'toca una casilla'} que no existe. El \`if\` del kernel los para antes de escribir.`,
    partes: [],
    relaciones: [],
  };
}

function casilla({ configuracion }: Estado, [x, y]: Par): PiezaViva {
  const { bloque: lado, datos: tabla } = configuracion;
  const quien = quienEscribe([x, y], configuracion);
  const division = (n: number, entre: number, da: number, resto: number): string =>
    `${String(n)} entre ${String(entre)} da ${String(da)} y ${resto === 1 ? 'sobra' : 'sobran'} ${String(resto)}.`;
  return {
    id: 'casilla',
    padre: null,
    nombre: `La columna ${String(x)} de la fila ${String(y)}`,
    valor: `hilo ${par(quien.hilo)} del bloque ${par(quien.bloque)}`,
    explicacion: `${division(x, lado[0], quien.bloque[0], quien.hilo[0])} ${division(y, lado[1], quien.bloque[1], quien.hilo[1])} La división dice el bloque, y el resto, el hilo.`,
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: 'memoria',
        explicacion: `Está en el sitio ${String(y)} · ${String(tabla[0])} + ${String(x)}, que es el ${String(quien.sitio)}.`,
      },
    ],
  };
}

function memoria({ configuracion, orden, hechos }: Estado): PiezaViva {
  const [ancho, alto] = configuracion.datos;
  const ultimo = orden[hechos - 1];
  const trozos = ultimo === undefined ? 0 : trozosDe(ultimo, configuracion).length;
  return {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria',
    valor: `${String(ancho * alto)} sitios seguidos`,
    explicacion:
      trozos < 2
        ? 'La tabla está escrita aquí, una fila detrás de otra.'
        : `La tabla está escrita aquí, una fila detrás de otra. Lo que ha escrito el último bloque queda en ${String(trozos)} trozos, uno por fila.`,
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { configuracion, orden } = estado;
  const [, numero] = /^bloque\/(0|[1-9]\d*)$/u.exec(id) ?? [];
  if (numero !== undefined) return Number(numero) < orden.length ? bloque(estado, Number(numero)) : null;
  switch (id) {
    case 'rejilla':
      return rejilla(estado);
    case 'datos':
      return datos(estado);
    case 'sobran':
      return sobran(estado);
    case 'casilla':
      return configuracion.casilla === null ? null : casilla(estado, configuracion.casilla);
    case 'memoria':
      return esLista(configuracion) ? null : memoria(estado);
    default:
      return null;
  }
}
