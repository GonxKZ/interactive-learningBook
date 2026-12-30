/** Las piezas de la mesa `bytes`: qué es cada cosa que se ve, cuánto vale y con qué se relaciona. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { binarioAgrupado, bitDe } from '../comun/bits.ts';
import { LARGO, type EstadoDeBytes, type Linea, type Orden } from './estado.ts';
import type { Regla, Suelto } from './norma.ts';
import {
  byteDe,
  cuantosMueve,
  estaCompleta,
  juntar,
  ordenAlLeer,
  pesoDelLugar,
  variableDe,
} from './programa.ts';
import {
  byteEscrito,
  caracterDe,
  direccionEscrita,
  escribirLinea,
  queHaceElByte,
  NOMBRES_DE_ORDEN,
  patronDeVariable,
  veredictoCorto,
} from './textos.ts';
import { bytesDe, TIPOS, valorEscrito, type Tipo } from './tipos.ts';

type Resto = Partial<Omit<PiezaViva, 'id' | 'padre' | 'nombre' | 'valor' | 'explicacion'>>;

function pieza(
  id: IdPieza,
  padre: IdPieza | null,
  nombre: string,
  valor: string,
  explicacion: string,
  resto: Resto = {},
): PiezaViva {
  return { id, padre, nombre, valor, explicacion, partes: [], relaciones: [], ...resto };
}

const relacion = (tipo: RelacionViva['tipo'], hacia: IdPieza, explicacion: string): RelacionViva => ({
  tipo,
  hacia,
  explicacion,
});

export const raices = ({ variables }: EstadoDeBytes): readonly IdPieza[] => [
  'programa',
  ...variables.map(({ nombre }) => `var-${nombre}`),
  'memoria',
  'lecturas',
  'maquina',
  'norma',
];

/* El programa ------------------------------------------------------------------------------------- */

const lineaDe = (numero: number): IdPieza => `programa/linea-${numero + 1}`;

const EXPLICACION_DE_LINEA: Readonly<Record<Linea['clase'], string>> = {
  declara: 'Da valor a una variable. Todavía no toca la tira.',
  guarda: 'Copia en la tira los bytes de una variable, en el orden de la máquina.',
  copia: 'Copia unos bytes que ya están ordenados. El orden de la máquina no cuenta.',
  lee: 'Forma un número con unos bytes de la tira.',
  'a-red': 'Deja la variable lista para guardarla con el byte más importante delante.',
};

function programa(estado: EstadoDeBytes): PiezaViva {
  const actual = estado.lineas[estado.linea];
  return pieza(
    'programa',
    null,
    'Programa',
    actual === undefined ? 'terminado' : `en la línea ${estado.linea + 1}`,
    '`p` apunta al primer byte de una tira de 16 pedida con `calloc`, que la entrega a cero.',
    { partes: estado.lineas.map((_, numero) => lineaDe(numero)) },
  );
}

function examinarLinea(estado: EstadoDeBytes, id: IdPieza): PiezaViva | null {
  const numero = Number(/^programa\/linea-([1-9]\d*)$/u.exec(id)?.[1] ?? 0) - 1;
  const linea = estado.lineas[numero];
  if (linea === undefined) return null;
  const cuantos = cuantosMueve(estado, linea);
  const como =
    numero < estado.linea
      ? 'hecha'
      : numero > estado.linea
        ? 'pendiente'
        : estado.hechos > 0
          ? `${estado.hechos} de ${cuantos} bytes`
          : 'es la que toca';
  const variable: readonly RelacionViva[] =
    linea.clase === 'copia'
      ? []
      : linea.clase === 'guarda'
        ? [relacion('describe', `var-${linea.nombre}`, `Lee los bytes de \`${linea.nombre}\`.`)]
        : [relacion('alimenta', `var-${linea.nombre}`, `Da valor a \`${linea.nombre}\`.`)];
  return pieza(
    id,
    'programa',
    `Línea ${numero + 1}`,
    `\`${escribirLinea(estado, linea)}\`: ${como}`,
    EXPLICACION_DE_LINEA[linea.clase],
    {
      relaciones: [
        ...variable,
        ...(cuantos === 0
          ? []
          : linea.clase === 'lee'
            ? [relacion('describe', 'memoria', `Lee ${cuantos} bytes de la tira.`)]
            : [relacion('alimenta', 'memoria', `Escribe ${cuantos} bytes en la tira.`)]),
      ],
    },
  );
}

/* Las variables ----------------------------------------------------------------------------------- */

/** En qué byte de la tira está cada byte de una variable, según la última línea que los movió. */
function lugaresEnLaTira(estado: EstadoDeBytes, nombre: string): ReadonlyMap<number, number> {
  const lugares = new Map<number, number>();
  for (const [numero, linea] of estado.lineas.entries()) {
    if ((linea.clase !== 'guarda' && linea.clase !== 'lee') || linea.nombre !== nombre) continue;
    const cuantos = cuantosMueve(estado, linea);
    const movidos = numero < estado.linea ? cuantos : numero === estado.linea ? estado.hechos : 0;
    const orden = linea.clase === 'lee' ? ordenAlLeer(estado, linea) : estado.orden;
    for (let lugar = 0; lugar < movidos; lugar += 1)
      lugares.set(pesoDelLugar(orden, cuantos, lugar), linea.en + lugar);
  }
  return lugares;
}

function examinarVariable(estado: EstadoDeBytes, id: IdPieza): PiezaViva | null {
  const [, nombre = '', byte] = /^var-([a-z0-9]+)(?:\/byte-([0-7]))?$/u.exec(id) ?? [];
  const variable = variableDe(estado, nombre);
  if (variable === undefined) return null;
  const { tipo, patron, llegados } = variable;
  const cuantos = bytesDe(tipo);
  if (byte === undefined) {
    const llegan = llegados.filter(Boolean).length;
    return pieza(
      id,
      null,
      `Variable ${nombre}`,
      estaCompleta(variable)
        ? `${patronDeVariable(variable)}, que como \`${tipo}\` vale ${valorEscrito(tipo, patron)}`
        : llegan === 0
          ? 'sin valor todavía'
          : `han llegado ${llegan} de sus ${cuantos} bytes`,
      `Un \`${tipo}\`, de ${cuantos === 1 ? 'un byte' : `${cuantos} bytes`}. Se escribe con el byte más importante a la izquierda, como cualquier número.`,
      { partes: Array.from({ length: cuantos }, (_, k): IdPieza => `${id}/byte-${cuantos - 1 - k}`) },
    );
  }
  const peso = Number(byte);
  if (peso >= cuantos) return null;
  const en = lugaresEnLaTira(estado, nombre).get(peso);
  return pieza(
    id,
    `var-${nombre}`,
    `Byte ${peso} de ${nombre}`,
    llegados[peso] === true ? byteEscrito(byteDe(patron, peso)) : 'sin llegar',
    queHaceElByte(peso, tipo),
    {
      relaciones:
        en === undefined
          ? []
          : [
              relacion(
                'equivale',
                `memoria/byte-${en}`,
                `En la tira es el de la dirección ${direccionEscrita(estado.direccion + en)}.`,
              ),
            ],
    },
  );
}

/* La tira ------------------------------------------------------------------------------------------ */

function memoria({ direccion, memoria: celdas }: EstadoDeBytes): PiezaViva {
  return pieza(
    'memoria',
    null,
    'Tira de memoria',
    `${LARGO} bytes desde ${direccionEscrita(direccion)}`,
    'Cada byte tiene su dirección, y la siguiente es una más. La memoria no sabe qué bytes van juntos ni de qué tipo son.',
    { partes: celdas.map((_, en): IdPieza => `memoria/byte-${en}`) },
  );
}

function parteDe(tipo: Tipo | Suelto): string {
  if (tipo === 'texto') return 'Se copió como parte de un texto que empieza';
  return tipo === 'bytes'
    ? 'Se copió como parte de unos bytes sueltos que empiezan'
    : `Es parte de un \`${tipo}\` que empieza`;
}

function examinarByte(estado: EstadoDeBytes, id: IdPieza): PiezaViva | null {
  const [, byte = '', bit] = /^memoria\/byte-(0|[1-9]\d?)(?:\/bit-([0-7]))?$/u.exec(id) ?? [];
  const en = Number(byte);
  const celda = byte === '' ? undefined : estado.memoria[en];
  if (celda === undefined) return null;
  const { valor, escrito: dejado, huella } = celda;
  if (bit !== undefined) {
    const posicion = Number(bit);
    return pieza(
      id,
      `memoria/byte-${en}`,
      `Bit ${posicion}`,
      String(bitDe(BigInt(valor), posicion)),
      `Pesa ${2 ** posicion} dentro de su byte. Dentro de un byte los bits no tienen dirección, así que no hay ningún orden que elegir.`,
    );
  }
  const escrito =
    huella === null
      ? 'Nadie le ha dado un tipo todavía. La memoria que entrega `calloc` está a cero.'
      : `${parteDe(huella.tipo)} en ${direccionEscrita(estado.direccion + huella.desde)}.`;
  return pieza(
    id,
    'memoria',
    `Byte ${en}`,
    `${byteEscrito(valor)} en ${direccionEscrita(estado.direccion + en)}`,
    valor !== dejado ? `${escrito} Después le has cambiado algún bit.` : escrito,
    {
      partes: Array.from({ length: 8 }, (_, k): IdPieza => `memoria/byte-${en}/bit-${7 - k}`),
      cifras: [
        { nombre: 'En decimal', valor: String(valor), categoria: 'norma' },
        { nombre: 'En binario', valor: binarioAgrupado(BigInt(valor), 8), categoria: 'norma' },
        { nombre: 'En ASCII', valor: caracterDe(valor), categoria: 'norma' },
      ],
    },
  );
}

/* Todas las lecturas a la vez ---------------------------------------------------------------------- */

const idDeTipo = (tipo: Tipo): IdPieza => `lecturas/${tipo.replace('_', '-')}`;

const ventana = ({ memoria: celdas, mirando }: EstadoDeBytes, cuantos: number): readonly number[] =>
  celdas.slice(mirando, mirando + cuantos).map(({ valor }) => valor);

/** Los tipos que caben entre el byte que se mira y el final de la tira. */
const tiposQueCaben = ({ mirando }: EstadoDeBytes): readonly Tipo[] =>
  TIPOS.filter((tipo) => mirando + bytesDe(tipo) <= LARGO);

function lecturas(estado: EstadoDeBytes): PiezaViva {
  return pieza(
    'lecturas',
    null,
    'Lecturas',
    `desde ${direccionEscrita(estado.direccion + estado.mirando)}`,
    'Los mismos bytes leídos con todos los tipos a la vez. Ninguna lectura es la buena: el tipo lo pone el programa.',
    { partes: [...tiposQueCaben(estado).map(idDeTipo), 'lecturas/texto'] },
  );
}

function examinarLectura(estado: EstadoDeBytes, id: IdPieza): PiezaViva | null {
  const primera = relacion('describe', `memoria/byte-${estado.mirando}`, 'Empieza en este byte.');
  if (id === 'lecturas/texto') {
    const letras = ventana(estado, 8).map(caracterDe).join('');
    return pieza(
      id,
      'lecturas',
      'Como texto',
      `\`${letras}\``,
      'Cada byte es un carácter ASCII. Los que no se pueden imprimir se ven como un punto. En un texto no hay orden que elegir, porque cada letra es un byte.',
      { relaciones: [primera], termino: 'ascii' },
    );
  }
  const tipo = tiposQueCaben(estado).find((uno) => idDeTipo(uno) === id);
  if (tipo === undefined) return null;
  const cuantos = bytesDe(tipo);
  const bytes = ventana(estado, cuantos);
  const leido = (orden: Orden): string => valorEscrito(tipo, juntar(bytes, orden));
  return pieza(
    id,
    'lecturas',
    `Como ${tipo}`,
    leido(estado.orden),
    cuantos === 1
      ? 'Un solo byte: da igual el orden de la máquina.'
      : `Junta ${cuantos} bytes, con el primero como ${estado.orden === 'little' ? 'el menos importante' : 'el más importante'}.`,
    {
      relaciones: [primera],
      cifras:
        cuantos === 1
          ? []
          : [
              { nombre: 'En little-endian', valor: leido('little'), categoria: 'implementacion' },
              { nombre: 'En big-endian', valor: leido('big'), categoria: 'implementacion' },
            ],
    },
  );
}

/* La máquina y la norma ---------------------------------------------------------------------------- */

const EXPLICACION_DEL_ORDEN: Readonly<Record<Orden, string>> = {
  little:
    'Al guardar un número de varios bytes, pone el menos importante en la dirección más baja. Así lo hace x86-64.',
  big: 'Al guardar un número de varios bytes, pone el más importante en la dirección más baja, en el orden en que lo escribimos. Es también el orden de la red.',
};

const maquina = ({ orden }: EstadoDeBytes): PiezaViva =>
  pieza('maquina', null, 'Orden de la máquina', NOMBRES_DE_ORDEN[orden], EXPLICACION_DEL_ORDEN[orden], {
    termino: 'endianness',
    categoria: 'implementacion',
  });

const EXPLICACION_DE_REGLA: Readonly<Record<Regla, string>> = {
  copia: '`memcpy` copia los bytes sin mirar de qué tipo son ni dónde empiezan.',
  'byte-a-byte': 'Cualquier objeto se puede leer y escribir byte a byte, con `unsigned char`.',
  'su-tipo':
    'Se usa el tipo con el que se escribió, o el mismo cambiando el signo, y la dirección es múltiplo de su tamaño.',
  'sin-tipo': 'Nadie ha dado un tipo a esos bytes, y la memoria que entrega `calloc` no lo trae puesto.',
  desalineado: 'El puntero apunta a una dirección que no es múltiplo del tamaño de su tipo (§6.3.2.3 ¶7).',
  'otro-tipo': 'Los bytes se escribieron con un tipo y se leen con otro (§6.5.1 ¶7).',
  'a-caballo':
    'El tipo es el mismo, pero se leen trozos de un número que empieza en otra dirección. La norma no dice con claridad qué pasa (§6.5.1 ¶6 y ¶7).',
};

/** De qué línea hay que hablar: de la primera que no está permitida o, si todas lo están, de la última. */
function lineaQueManda(reglas: EstadoDeBytes['reglas']): number {
  const prohibida = reglas.findIndex((regla) => regla === 'desalineado' || regla === 'otro-tipo');
  if (prohibida >= 0) return prohibida;
  const dudosa = reglas.indexOf('a-caballo');
  return dudosa >= 0 ? dudosa : reglas.findLastIndex((regla) => regla !== null);
}

function norma({ reglas }: EstadoDeBytes): PiezaViva {
  const cual = lineaQueManda(reglas);
  const regla = reglas[cual] ?? null;
  const explicacion = regla === null ? 'Todavía no se ha tocado la tira.' : EXPLICACION_DE_REGLA[regla];
  const estropea = regla === 'desalineado' || regla === 'otro-tipo';
  return pieza(
    'norma',
    null,
    'Lo que dice C',
    regla === null ? veredictoCorto(null) : `línea ${cual + 1}: ${veredictoCorto(regla)}`,
    estropea
      ? `${explicacion} Con una línea así, C no promete nada de lo que haga el programa entero.`
      : explicacion,
    {
      categoria: 'norma',
      termino: 'alineacion',
      relaciones: regla === null ? [] : [relacion('describe', lineaDe(cual), 'Se refiere a esta línea.')],
    },
  );
}

export function examinar(estado: EstadoDeBytes, id: IdPieza): PiezaViva | null {
  if (id.startsWith('var-')) return examinarVariable(estado, id);
  if (id.startsWith('memoria/')) return examinarByte(estado, id);
  if (id.startsWith('programa/')) return examinarLinea(estado, id);
  if (id.startsWith('lecturas/')) return examinarLectura(estado, id);
  switch (id) {
    case 'programa':
      return programa(estado);
    case 'memoria':
      return memoria(estado);
    case 'lecturas':
      return lecturas(estado);
    case 'maquina':
      return maquina(estado);
    case 'norma':
      return norma(estado);
    default:
      return null;
  }
}
