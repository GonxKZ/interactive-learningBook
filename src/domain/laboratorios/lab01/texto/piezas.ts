/** Las piezas de la mesa `texto`: qué es cada cosa que se ve, cuánto vale y con qué se relaciona. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { literal } from '#dominio/texto/marcado.ts';
import { decimal } from '../comun/bits.ts';
import { codificar, esSustituto, existe, unidadesDe, type Codificacion } from './codigos.ts';
import type { EstadoDeTexto, Linea } from './estado.ts';
import { hayBytes, letrasDe, medir } from './programa.ts';
import {
  bitsDelLector,
  bytesEscritos,
  conCodigo,
  dibujarLetra,
  escribirEntrada,
  escribirLinea,
  NOMBRES_DE_CODIFICACION,
  papelDe,
  partido,
  partir,
  porQue,
  textoEscrito,
} from './textos.ts';

type Resto = Partial<Omit<PiezaViva, 'id' | 'padre' | 'nombre' | 'valor' | 'explicacion'>>;

const pieza = (
  id: IdPieza,
  padre: IdPieza | null,
  nombre: string,
  valor: string,
  explicacion: string,
  resto: Resto = {},
): PiezaViva => ({ id, padre, nombre, valor, explicacion, partes: [], relaciones: [], ...resto });

const relacion = (tipo: RelacionViva['tipo'], hacia: IdPieza, explicacion: string): RelacionViva => ({
  tipo,
  hacia,
  explicacion,
});

/** Los números de 0 a `cuantos` − 1. */
const hasta = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, cual) => cual);

export const raices = ({ leyendo }: EstadoDeTexto): readonly IdPieza[] => [
  'programa',
  'texto',
  'bytes',
  ...(leyendo === null ? [] : ['lector']),
  'medidas',
];

/* El programa ------------------------------------------------------------------------------------- */

const lineaDe = (numero: number): IdPieza => `programa/linea-${numero + 1}`;

const EXPLICACION_DE_LINEA: Readonly<Record<Linea['clase'], string>> = {
  escribe: 'Pasa cada punto del texto a sus bytes, uno detrás de otro.',
  lee: 'Mira los bytes de izquierda a derecha y saca los puntos que forman.',
  corta: 'Se queda con los bytes que hay a partir de ese sitio. No sabe dónde empieza cada letra.',
  normaliza:
    'Cambia los puntos por otros que se ven igual, para que cada letra se escriba de una sola manera.',
};

function programa(estado: EstadoDeTexto): PiezaViva {
  const { lineas, linea, parada } = estado;
  return pieza(
    'programa',
    null,
    'Programa',
    parada !== null
      ? `parado en la línea ${linea + 1}`
      : linea < lineas.length
        ? `en la línea ${linea + 1}`
        : 'terminado',
    'En Python, `t` es un texto, hecho de puntos de código, y `b` es una fila de bytes.',
    { partes: ['programa/entrada', ...lineas.map((_, numero) => lineaDe(numero))] },
  );
}

function deLinea(linea: Linea): readonly RelacionViva[] {
  switch (linea.clase) {
    case 'escribe':
      return [
        relacion('describe', 'texto', 'Lee los puntos de `t`.'),
        relacion('alimenta', 'bytes', 'Escribe los bytes de `b`.'),
      ];
    case 'lee':
      return [
        relacion('describe', 'bytes', 'Lee los bytes de `b`.'),
        relacion('alimenta', 'texto', 'Deja en `t` lo que ha leído.'),
      ];
    case 'corta':
      return [relacion('alimenta', 'bytes', 'Quita bytes del principio de `b`.')];
    case 'normaliza':
      return [relacion('alimenta', 'texto', 'Cambia los puntos de `t`.')];
  }
}

function comoVa({ linea, hechos, parada, texto, bytes }: EstadoDeTexto, numero: number, suya: Linea): string {
  if (numero < linea) return 'hecha';
  if (numero > linea) return 'pendiente';
  if (parada !== null) return 'se ha parado aquí';
  if (hechos === 0) return 'es la que toca';
  return suya.clase === 'escribe'
    ? `${hechos} de ${texto.length} puntos`
    : `${hechos} de ${bytes.length} bytes`;
}

function examinarLinea(estado: EstadoDeTexto, id: IdPieza): PiezaViva | null {
  if (id === 'programa/entrada') {
    const deBytes = estado.entrada.clase === 'bytes';
    return pieza(
      id,
      'programa',
      'Con qué empieza',
      `\`${escribirEntrada(estado.entrada)}\``,
      deBytes
        ? 'Unos bytes que han llegado de fuera. Nada dice en ellos cómo hay que leerlos.'
        : 'Un texto escrito dentro del programa.',
      {
        relaciones: [relacion('alimenta', deBytes ? 'bytes' : 'texto', 'Es el primer valor que tiene.')],
      },
    );
  }
  const numero = Number(/^programa\/linea-([1-9]\d*)$/u.exec(id)?.[1] ?? 0) - 1;
  const linea = estado.lineas[numero];
  if (linea === undefined) return null;
  return pieza(
    id,
    'programa',
    `Línea ${numero + 1}`,
    `\`${escribirLinea(linea)}\`: ${comoVa(estado, numero, linea)}`,
    EXPLICACION_DE_LINEA[linea.clase],
    { relaciones: deLinea(linea) },
  );
}

/* El texto ---------------------------------------------------------------------------------------- */

const puntoDe = (numero: number): IdPieza => `texto/punto-${numero + 1}`;

/** Los bytes de `b` que son de cada punto de `t`, mientras `b` sea lo que se ha escrito con él. */
function bytesDelPunto(
  { cortes, bytes, texto, leyendo, escritoEn }: EstadoDeTexto,
  cual: number,
): readonly [number, number] | null {
  const punto = texto[cual];
  const desde = cortes[cual];
  if (leyendo !== null || escritoEn === null || punto === undefined || desde === undefined || desde === null)
    return null;
  const cuantos = codificar(punto, escritoEn)?.length ?? 0;
  return desde + cuantos <= bytes.length ? [desde, desde + cuantos] : null;
}

function examinarTexto(estado: EstadoDeTexto, id: IdPieza): PiezaViva | null {
  const { texto, lineas, linea } = estado;
  if (id === 'texto') {
    const nadieLoHaLeido =
      estado.entrada.clase === 'bytes' && lineas.slice(0, linea).every(({ clase }) => clase !== 'lee');
    return pieza(
      id,
      null,
      'Texto `t`',
      nadieLoHaLeido ? 'todavía no hay' : textoEscrito(texto),
      'Una fila de puntos de código. Cada uno es un número que Unicode da a un signo: una letra, un acento, un emoji.',
      { partes: texto.map((_, cual) => puntoDe(cual)) },
    );
  }
  const cual = Number(/^texto\/punto-([1-9]\d*)$/u.exec(id)?.[1] ?? 0) - 1;
  const punto = texto[cual];
  if (punto === undefined) return null;
  const suyos = bytesDelPunto(estado, cual);
  return pieza(id, 'texto', `Punto ${cual + 1}`, conCodigo(punto), explicarPunto(punto), {
    cifras: existe(punto)
      ? [
          { nombre: 'Número', valor: decimal(BigInt(punto)), categoria: 'norma' },
          {
            nombre: 'Bytes en UTF-8',
            valor: String(codificar(punto, 'utf-8')?.length ?? 0),
            categoria: 'norma',
          },
          { nombre: 'Unidades en UTF-16', valor: String(unidadesDe(punto).length), categoria: 'norma' },
        ]
      : [],
    relaciones:
      suyos === null
        ? []
        : hasta(suyos[1] - suyos[0]).map((lugar) =>
            relacion('alimenta', byteDe(suyos[0] + lugar), 'Una parte de sus bits está en ese byte.'),
          ),
  });
}

function explicarPunto(punto: number): string {
  if (esSustituto(punto)) return 'Sin la otra mitad no es ningún signo.';
  if (!existe(punto)) return 'Unicode acaba en U+10FFFF. Solo puede haber salido de leer sin comprobar.';
  if (punto < 0x80)
    return 'Es de los 128 de ASCII, que en UTF-8 y en Latin-1 ocupan un byte y tienen el mismo.';
  if (punto < 0x100) return 'Está entre los 256 de Latin-1, pero en UTF-8 ya necesita dos bytes.';
  return punto < 0x1_0000
    ? 'Le basta una unidad de 16 bits. En Latin-1 no está.'
    : 'Pasa de 16 bits, y en UTF-16 ocupa dos unidades.';
}

/* Los bytes --------------------------------------------------------------------------------------- */

const byteDe = (numero: number): IdPieza => `bytes/byte-${numero}`;

/** Con qué se miran los bytes: con lo que los lee, con lo que los escribió o con UTF-8. */
const conQue = ({ leyendo, escritoEn }: EstadoDeTexto): Codificacion =>
  leyendo?.codificacion ?? escritoEn ?? 'utf-8';

/** A qué trozo de lo leído pertenece un byte. */
const trozoDe = ({ leidos }: EstadoDeTexto, numero: number): number =>
  leidos.findIndex(({ desde, hasta: fin }) => numero >= desde && numero < fin);

function examinarBytes(estado: EstadoDeTexto, id: IdPieza): PiezaViva | null {
  const { bytes } = estado;
  if (id === 'bytes')
    return pieza(
      id,
      null,
      'Bytes `b`',
      bytes.length > 0
        ? bytesEscritos(bytes)
        : hayBytes(estado)
          ? 'ninguno'
          : estado.parada === null
            ? 'todavía no hay'
            : 'no llega a existir',
      estado.previo === null
        ? 'Lo que se guarda en un archivo o se manda por la red. Los bytes no dicen en qué codificación están.'
        : 'Los que lleva escritos la línea. En Python, `b` no los tiene hasta que la línea acaba.',
      { partes: bytes.map((_, numero) => byteDe(numero)) },
    );
  const [, cual = '', parte] = /^bytes\/byte-(0|[1-9]\d*)(?:\/(marca|carga))?$/u.exec(id) ?? [];
  const numero = cual === '' ? -1 : Number(cual);
  const byte = bytes[numero];
  if (byte === undefined) return null;
  const enUtf8 = conQue(estado) === 'utf-8';
  if (parte !== undefined) return enUtf8 ? examinarParte(id, byteDe(numero), numero, byte, parte) : null;
  return elByte(estado, id, numero, byte, enUtf8);
}

function elByte(
  estado: EstadoDeTexto,
  id: IdPieza,
  numero: number,
  byte: number,
  enUtf8: boolean,
): PiezaViva {
  const trozo = trozoDe(estado, numero);
  const { carga } = partir(byte);
  return pieza(
    id,
    'bytes',
    `\`b[${numero}]\``,
    enUtf8 ? `${bytesEscritos([byte])} = ${partido(byte)}` : bytesEscritos([byte]),
    enUtf8
      ? papelDe(byte)
      : conQue(estado) === 'latin-1'
        ? 'En Latin-1, un byte es una letra: la que tiene ese mismo número en Unicode.'
        : `En UTF-16 van de dos en dos. Este es el ${numero % 2 === 0 ? 'menos' : 'más'} importante de los suyos.`,
    {
      partes: !enUtf8 ? [] : carga === '' ? [`${id}/marca`] : [`${id}/marca`, `${id}/carga`],
      relaciones:
        trozo < 0
          ? []
          : [relacion('alimenta', `lector/trozo-${trozo + 1}`, 'De este byte sale ese trozo de lo leído.')],
    },
  );
}

/** El nombre dice de qué byte es: si cambian los bytes, la carga de uno no es la del otro. */
function examinarParte(
  id: IdPieza,
  padre: IdPieza,
  numero: number,
  byte: number,
  parte: string,
): PiezaViva | null {
  const { marca, carga } = partir(byte);
  if (parte === 'marca')
    return pieza(
      id,
      padre,
      `Marca de \`b[${numero}]\``,
      `\`${marca}\``,
      'Los primeros bits, hasta el primer 0. Dicen si el byte abre una letra, y de cuántos bytes, o si la sigue.',
    );
  return carga === ''
    ? null
    : pieza(
        id,
        padre,
        `Carga de \`b[${numero}]\``,
        `\`${carga}\``,
        'Los bits que quedan. Son un trozo del número de la letra, y se juntan con los de los demás bytes.',
      );
}

/* Quien lee --------------------------------------------------------------------------------------- */

const COMO_LEE = {
  parar: 'Comprueba cada byte y, si uno no puede ir donde está, para el programa.',
  sustituir: 'Comprueba cada byte. Donde no se puede leer pone un U+FFFD y sigue.',
  'sin-mirar': 'Cuenta los unos del primer byte y se fía de los que vienen detrás, sin mirar cómo empiezan.',
} as const;

function lector(estado: EstadoDeTexto): PiezaViva | null {
  const { leyendo, lector: suyo, leidos, bytes } = estado;
  if (leyendo === null) return null;
  const aMedias = suyo.faltan > 0;
  return pieza(
    'lector',
    null,
    'Quien lee',
    aMedias
      ? `en ${NOMBRES_DE_CODIFICACION[leyendo.codificacion]}, con una letra a medias`
      : `en ${NOMBRES_DE_CODIFICACION[leyendo.codificacion]}, entre letra y letra`,
    leyendo.codificacion === 'latin-1'
      ? 'No tiene nada que comprobar, porque en Latin-1 vale cualquier byte.'
      : COMO_LEE[leyendo.alFallar],
    {
      partes: [
        'lector/espera',
        ...(aMedias && bytes[suyo.desde] !== undefined ? ['lector/lleva'] : []),
        ...leidos.map((_, cual) => `lector/trozo-${cual + 1}`),
      ],
      relaciones: [
        relacion('describe', 'bytes', 'Los mira de izquierda a derecha.'),
        relacion('alimenta', 'texto', 'Al acabar, lo leído pasa a `t`.'),
      ],
    },
  );
}

function espera({ lector: { faltan, minimo, maximo }, leyendo }: EstadoDeTexto): readonly [string, string] {
  if (leyendo?.codificacion === 'latin-1') return ['cualquier byte', 'Todos valen.'];
  if (leyendo?.codificacion === 'utf-16-le')
    return faltan === 0
      ? [
          'una unidad de 16 bits',
          'Si está entre `d800` y `dbff`, es la primera mitad de un par y habrá que esperar a la otra.',
        ]
      : ['la segunda mitad del par', 'Tiene que estar entre `dc00` y `dfff`.'];
  if (leyendo?.alFallar === 'sin-mirar')
    return faltan === 0
      ? ['el primer byte de una letra', 'Le vale cualquiera.']
      : [
          `${faltan} ${faltan === 1 ? 'byte' : 'bytes'} más`,
          'Le vale cualquiera, aunque no empiece por `10`.',
        ];
  if (faltan === 0)
    return [
      'el primer byte de una letra',
      'Valen los que empiezan por `0`, y de `c2` a `f4`. Los que empiezan por `10` no pueden abrir ninguna.',
    ];
  return [
    `un byte de ${bytesEscritos([minimo])} a ${bytesEscritos([maximo])}`,
    minimo === 0x80 && maximo === 0xbf
      ? 'Son los que empiezan por `10`.'
      : 'Aquí no vale cualquiera de los que empiezan por `10`: con otro, el punto cabría en menos bytes, sería medio par de UTF-16 o se saldría de Unicode.',
  ];
}

function examinarLector(estado: EstadoDeTexto, id: IdPieza): PiezaViva | null {
  const { leyendo, lector: suyo, leidos, bytes } = estado;
  if (leyendo === null) return null;
  if (id === 'lector/espera') {
    const [valor, explicacion] = espera(estado);
    return pieza(id, 'lector', 'Espera', valor, explicacion);
  }
  if (id === 'lector/lleva') {
    const primero = bytes[suyo.desde];
    if (suyo.faltan === 0 || primero === undefined) return null;
    return pieza(
      id,
      'lector',
      'Lleva',
      leyendo.codificacion === 'utf-8' ? bitsDelLector(suyo, primero) : `\`${suyo.llevo.toString(16)}\``,
      'Lo que ya ha llegado de la letra que está a medias. Es todo lo que recuerda entre un byte y el siguiente.',
      { relaciones: [relacion('describe', byteDe(suyo.desde), 'La letra empezó en ese byte.')] },
    );
  }
  const trozo = leidos[Number(/^lector\/trozo-([1-9]\d*)$/u.exec(id)?.[1] ?? 0) - 1];
  if (trozo === undefined) return null;
  const { punto, motivo, desde, hasta: fin } = trozo;
  const suyos = bytesEscritos(bytes.slice(desde, fin));
  return pieza(
    id,
    'lector',
    punto === null ? 'Ilegible' : 'Letra',
    punto === null ? suyos : conCodigo(punto),
    motivo === null
      ? `Sale de ${suyos}.`
      : porQue(
          motivo,
          bytes[motivo === 'primero-imposible' || motivo === 'continuacion-suelta' ? desde : fin] ?? 0,
        ),
  );
}

/* Cuánto mide ------------------------------------------------------------------------------------- */

const MEDIDAS = {
  bytes: [
    'En bytes',
    'Lo que ocupa en un archivo guardado en UTF-8. Es lo que cuenta `strlen` en C, si el texto no lleva ningún U+0000.',
  ],
  unidades: [
    'En unidades de 16 bits',
    'Lo que contestan `length` en JavaScript y `length()` en Java, que cuentan los textos en UTF-16.',
  ],
  puntos: ['En puntos de código', 'Lo que contesta `len` en Python.'],
  letras: [
    'En letras',
    'Lo que contaría una persona. Para saberlo hacen falta las tablas de Unicode, que dicen qué puntos se dibujan juntos.',
  ],
} as const;
const NOMBRES_DE_MEDIDA = ['bytes', 'unidades', 'puntos', 'letras'] as const;

function examinarMedidas({ texto }: EstadoDeTexto, id: IdPieza): PiezaViva | null {
  const medidas = medir(texto);
  if (id === 'medidas')
    return pieza(
      id,
      null,
      'Cuánto mide `t`',
      NOMBRES_DE_MEDIDA.map((cual) => medidas[cual]).join(', '),
      'Cuatro maneras de contarlo, y las cuatro son correctas. En un texto que solo tiene letras de ASCII coinciden, y un programa que las confunde puede tardar en fallar.',
      { partes: NOMBRES_DE_MEDIDA.map((cual) => `medidas/${cual}`) },
    );
  const cual = NOMBRES_DE_MEDIDA.find((una) => id === `medidas/${una}`);
  if (cual === undefined) return null;
  const [nombre, explicacion] = MEDIDAS[cual];
  const separadas =
    cual === 'letras' && texto.length > 0
      ? ` (${literal(letrasDe(texto).map(dibujarLetra).join(' · '))})`
      : '';
  return pieza(id, 'medidas', nombre, `${medidas[cual]}${separadas}`, explicacion, {
    relaciones: [relacion('describe', 'texto', 'Lo mide.')],
  });
}

export function examinar(estado: EstadoDeTexto, id: IdPieza): PiezaViva | null {
  if (id === 'programa') return programa(estado);
  if (id === 'lector') return lector(estado);
  switch (id.replace(/\/.*$/u, '')) {
    case 'programa':
      return examinarLinea(estado, id);
    case 'texto':
      return examinarTexto(estado, id);
    case 'bytes':
      return examinarBytes(estado, id);
    case 'lector':
      return examinarLector(estado, id);
    case 'medidas':
      return examinarMedidas(estado, id);
    default:
      return null;
  }
}
