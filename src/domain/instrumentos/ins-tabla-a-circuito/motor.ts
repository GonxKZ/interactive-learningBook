/**
 * De una tabla de verdad a un circuito, paso a paso: un producto por fila, juntar los que se diferencian en
 * una sola entrada, quedarse con los imprescindibles y montar las NAND.
 */
import { BIBLIOTECA } from '../../circuitos/biblioteca.ts';
import { abrirHastaPuertas } from '../../circuitos/puertas.ts';
import {
  cabeEn,
  contiene,
  enNand,
  juntar,
  primosDe,
  productosDe,
  simplificar,
  type Producto,
} from '../../circuitos/simplificar.ts';
import { entradasDeFila, tablaDe } from '../../circuitos/tabla.ts';
import type { Motor, PiezaViva, Transicion } from '../../laboratorios/nucleo/motor.ts';

export interface Configuracion {
  readonly entradas: readonly string[];
  /** Lo que da la función en cada fila, con la primera entrada como cifra que más pesa. */
  readonly columna: readonly number[];
}

export type Fase = 'tabla' | 'juntando' | 'elegidos' | 'montado';

export interface Estado {
  readonly entradas: readonly string[];
  readonly columna: readonly number[];
  readonly fase: Fase;
  /** Los productos que hay ahora, todos con el mismo número de entradas miradas. */
  readonly capa: readonly Producto[];
  /** Los que han salido de juntar dos de la capa. */
  readonly nuevos: readonly Producto[];
  /** Los de esta capa que ya se han juntado con otro. */
  readonly juntados: readonly Producto[];
  /** Los que no se han podido juntar con nadie, de cualquier capa. */
  readonly sueltos: readonly Producto[];
  readonly elegidos: readonly Producto[];
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'marca'; readonly fila: number };

export type Suceso =
  | { readonly tipo: 'cuenta'; readonly texto: string; readonly piezas: readonly string[] }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

type Paso = Transicion<Estado, Suceso>;

const literal = (entrada: string, pide: string): string =>
  pide === '1' ? `\`${entrada}\`` : `NO \`${entrada}\``;

/** «`a` Y NO `b`» */
export function decirProducto(entradas: readonly string[], producto: Producto): string {
  const pedidas = entradas.flatMap((entrada, i) => {
    const pide = producto[i] ?? '-';
    return pide === '-' ? [] : [literal(entrada, pide)];
  });
  return pedidas.length === 0 ? 'siempre 1' : pedidas.join(' Y ');
}

export const idDeProducto = (producto: Producto): string => `producto-${producto.replaceAll('-', 'x')}`;

const cuantasPuertas = (entradas: readonly string[], productos: readonly Producto[]): number =>
  abrirHastaPuertas(enNand(entradas, productos), BIBLIOTECA).puertas.length;

/** Las puertas del circuito que sale de la receta y las del simplificado. */
export const puertasDe = ({
  entradas,
  columna,
}: Estado): { readonly receta: number; readonly simplificado: number } => ({
  receta: cuantasPuertas(entradas, productosDe(columna)),
  simplificado: cuantasPuertas(entradas, simplificar(columna)),
});

const iniciar = ({ entradas, columna }: Configuracion): Estado => ({
  entradas,
  columna,
  fase: 'tabla',
  capa: [],
  nuevos: [],
  juntados: [],
  sueltos: [],
  elegidos: [],
});

interface Pareja {
  readonly uno: Producto;
  readonly otro: Producto;
  readonly junto: Producto;
}

/** La primera pareja de la capa que da un producto que todavía no está. */
function parejaPendiente({ capa, nuevos }: Estado): Pareja | null {
  for (const [i, uno] of capa.entries()) {
    for (const otro of capa.slice(i + 1)) {
      const junto = juntar(uno, otro);
      if (junto !== null && !nuevos.includes(junto)) return { uno, otro, junto };
    }
  }
  return null;
}

/** Pasa al estado nuevo y lo cuenta, señalando todas las piezas que han cambiado y solo esas. */
function contado(antes: Estado, estado: Estado, texto: string): Paso {
  const verlo = (cual: Estado, id: string): string => JSON.stringify(examinar(cual, id));
  const piezas = [...new Set([...piezasDe(antes), ...piezasDe(estado)])].filter(
    (id) => verlo(antes, id) !== verlo(estado, id),
  );
  return { estado, sucesos: [{ tipo: 'cuenta', texto, piezas }] };
}

function escribirReceta(estado: Estado): Paso {
  const capa = productosDe(estado.columna);
  const texto =
    capa.length === 0
      ? 'La tabla no da 1 en ninguna fila, así que no hay productos.'
      : capa.length === 1
        ? 'La tabla da 1 en 1 fila, así que la receta pide 1 producto.'
        : `La tabla da 1 en ${capa.length} filas, así que la receta pide ${capa.length} productos, uno por fila.`;
  return contado(estado, { ...estado, fase: 'juntando', capa }, texto);
}

/** Al juntar dos entran también en el producto nuevo todas las parejas que darían el mismo. */
function juntarPareja(antes: Estado, estado: Estado, { uno, otro, junto }: Pareja): Paso {
  const lugar = Array.from(uno).findIndex((cifra, i) => cifra !== otro[i]);
  const { entradas } = estado;
  const decir = (producto: Producto): string => decirProducto(entradas, producto);
  const caben = estado.capa.filter((producto) => cabeEn(junto, producto));
  const demas = caben.filter((producto) => producto !== uno && producto !== otro).map(decir);
  const juntos = Array.from(junto).every((pide) => pide === '-')
    ? 'Juntos valen siempre 1, sin mirar ninguna entrada.'
    : `Juntos son ${decir(junto)}, que no la mira.`;
  const tambien =
    demas.length === 0
      ? ''
      : ` En ese producto caben también ${demas.slice(0, -1).join(', ')} y ${demas.at(-1) ?? ''}.`;
  return contado(
    antes,
    {
      ...estado,
      nuevos: [...estado.nuevos, junto],
      juntados: [...estado.juntados, ...caben.filter((producto) => !estado.juntados.includes(producto))],
    },
    `${decir(uno)} y ${decir(otro)} solo se diferencian en \`${entradas[lugar] ?? ''}\`. ${juntos}${tambien}`,
  );
}

/** Lo que quede sin juntar en la capa se aparta, y los productos nuevos pasan a ser la capa siguiente. */
function cerrarCapa(estado: Estado): Estado {
  const { capa, juntados, nuevos, sueltos } = estado;
  return {
    ...estado,
    sueltos: [...sueltos, ...capa.filter((producto) => !juntados.includes(producto))],
    capa: nuevos,
    nuevos: [],
    juntados: [],
  };
}

function elegir(estado: Estado): Paso {
  const elegidos = simplificar(estado.columna);
  const cuantos =
    elegidos.length === 1 ? 'Con 1 producto se cubren' : `Con ${elegidos.length} productos se cubren`;
  return contado(
    estado,
    { ...cerrarCapa(estado), fase: 'elegidos', elegidos },
    elegidos.length === 0
      ? 'No hay nada que juntar ni nada que cubrir.'
      : `Ya no se puede juntar nada más. ${cuantos} todas las filas que dan 1.`,
  );
}

function sigue(estado: Estado): Paso {
  switch (estado.fase) {
    case 'tabla':
      return escribirReceta(estado);
    case 'juntando': {
      const pareja = parejaPendiente(estado);
      if (pareja !== null) return juntarPareja(estado, estado, pareja);
      const cerrada = cerrarCapa(estado);
      const otra = parejaPendiente(cerrada);
      return otra === null ? elegir(estado) : juntarPareja(estado, cerrada, otra);
    }
    case 'elegidos': {
      const { receta, simplificado } = puertasDe(estado);
      const cuantas = `${simplificado} ${simplificado === 1 ? 'puerta' : 'puertas'}`;
      return contado(
        estado,
        { ...estado, fase: 'montado' },
        `El circuito tiene ${cuantas}. Con la receta sin simplificar serían ${receta}.`,
      );
    }
    case 'montado':
      return {
        estado,
        sucesos: [
          {
            tipo: 'no-procede',
            motivo: 'El circuito ya está montado. Cambia una fila de la tabla para hacer otro.',
          },
        ],
      };
  }
}

function marcar(estado: Estado, fila: number): Paso {
  if (!Number.isInteger(fila) || fila < 0 || fila >= estado.columna.length)
    return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'La tabla no tiene esa fila.' }] };
  const columna = estado.columna.map((bit, i) => (i === fila ? 1 - bit : bit));
  return contado(
    estado,
    iniciar({ entradas: estado.entradas, columna }),
    `La fila ${fila} da ahora un ${columna[fila] ?? 0}. Hay que volver a empezar, porque la función es otra.`,
  );
}

/** Los productos que se ven: los de la capa, los que van saliendo y los que se han quedado sueltos. */
const productosALaVista = ({ capa, nuevos, sueltos, elegidos, fase }: Estado): readonly Producto[] =>
  fase === 'elegidos' || fase === 'montado' ? elegidos : [...sueltos, ...capa, ...nuevos];

function producto(estado: Estado, id: string): PiezaViva | null {
  const patron = productosALaVista(estado).find((otro) => idDeProducto(otro) === id);
  if (patron === undefined) return null;
  const filas = estado.columna.flatMap((_, fila) => (contiene(patron, fila) ? [fila] : []));
  const juntado = estado.juntados.includes(patron);
  return {
    id,
    padre: null,
    nombre: `Producto ${patron.replaceAll('-', '·')}`,
    valor: decirProducto(estado.entradas, patron),
    explicacion: juntado
      ? 'Ya se ha juntado con otro, y lo que cubría lo cubre también el producto nuevo.'
      : `Vale 1 en ${filas.length === 1 ? 'una fila' : `${filas.length} filas`} de la tabla.`,
    partes: [],
    relaciones: filas.map((fila) => ({
      tipo: 'describe' as const,
      hacia: `tabla/fila-${fila}`,
      explicacion: 'En esta fila las entradas son justo las que pide.',
    })),
  };
}

function fila({ entradas, columna }: Estado, numero: number): PiezaViva | null {
  const bit = columna[numero];
  if (bit === undefined) return null;
  const valores = Object.entries(entradasDeFila(entradas, numero))
    .map(([nombre, valor]) => `\`${nombre}\` = ${valor}`)
    .join(', ');
  return {
    id: `tabla/fila-${numero}`,
    padre: 'tabla',
    nombre: `Fila ${numero}`,
    valor: String(bit),
    explicacion: `Lo que tiene que dar el circuito con ${valores}.`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'tabla') {
    const unos = estado.columna.filter((bit) => bit === 1).length;
    return {
      id,
      padre: null,
      nombre: 'Tabla de verdad',
      valor: `${unos} de ${estado.columna.length} filas dan 1`,
      explicacion: 'Es lo único que se le pide al circuito. Toca una fila para cambiar lo que da.',
      partes: estado.columna.map((_, numero) => `tabla/fila-${numero}`),
      relaciones: [],
    };
  }
  if (id === 'circuito') {
    if (estado.fase !== 'montado') return null;
    const { receta, simplificado } = puertasDe(estado);
    return {
      id,
      padre: null,
      nombre: 'Circuito',
      valor: `${simplificado} ${simplificado === 1 ? 'puerta' : 'puertas'}`,
      explicacion: 'Los productos elegidos, hechos con inversores y NAND de dos entradas.',
      cifras: [
        { nombre: 'Puertas con la receta sin simplificar', valor: String(receta), categoria: 'ilustracion' },
      ],
      partes: [],
      relaciones: [],
    };
  }
  const numero = /^tabla\/fila-(\d+)$/u.exec(id)?.[1];
  return numero === undefined ? producto(estado, id) : fila(estado, Number(numero));
}

const piezasDe = (estado: Estado): readonly string[] => [
  'tabla',
  ...productosALaVista(estado).map(idDeProducto),
  ...(estado.fase === 'montado' ? ['circuito'] : []),
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tabla-a-circuito',
  iniciar,
  reducir: (estado, accion) => (accion.tipo === 'sigue' ? sigue(estado) : marcar(estado, accion.fila)),
  siguiente: ({ fase }) => (fase === 'montado' ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'marca') return `Cambia lo que da la fila ${accion.fila}`;
    switch (estado.fase) {
      case 'tabla':
        return 'Escribe un producto por cada fila que da 1';
      case 'juntando':
        return 'Busca dos productos que se puedan juntar';
      case 'elegidos':
        return 'Monta el circuito con NAND';
      case 'montado':
        return 'Intenta seguir, con el circuito ya montado';
    }
  },
  narrar: (suceso) =>
    suceso.tipo === 'cuenta' ? { texto: suceso.texto, piezas: suceso.piezas } : { texto: suceso.motivo },
  piezas: piezasDe,
  examinar,
  invariantes: [
    {
      nombre: 'los productos que hay cubren las filas que dan 1 y ninguna más',
      seCumple: (estado) =>
        estado.fase === 'tabla' ||
        estado.columna.every(
          (bit, numero) =>
            productosALaVista(estado).some((patron) => contiene(patron, numero)) === (bit === 1),
        ),
    },
    {
      nombre: 'lo que se queda suelto no se podía juntar con nada',
      seCumple: ({ sueltos, columna }) => sueltos.every((producto) => primosDe(columna).includes(producto)),
    },
    {
      nombre: 'el circuito montado da la misma tabla que se pedía',
      seCumple: ({ fase, entradas, elegidos, columna }) =>
        fase !== 'montado' ||
        tablaDe(enNand(entradas, elegidos), BIBLIOTECA).every(
          ({ salidas }, numero) => salidas[0] === columna[numero],
        ),
    },
  ],
};
