/** Lo que se puede cambiar en la mesa libre antes de empezar, y lo que se le puede pedir en marcha. */
import type { Programa } from '#dominio/laboratorios/lab02/cache/programas.ts';
import { prepararPrograma } from '#dominio/laboratorios/lab02/cache/programas.ts';
import { DREPPER } from '#dominio/laboratorios/lab02/cache/publicado.ts';
import type {
  AccionDeMesa,
  ConfiguracionDeMesa,
  EstadoDeMesa,
  Ritmo,
} from '#dominio/laboratorios/lab02/cache/tipos.ts';
import { conjuntosDe, lineasDe } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Escritura, Inclusion, Nivel, Reemplazo } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { literal } from '#dominio/texto/marcado.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

type Mesa = ConfiguracionDeMesa;

/** Lo que se elige del segundo nivel: que no lo haya o qué guarda de lo que tiene el primero. */
type SegundoNivel = 'ninguno' | Inclusion;

/** La caché de la mesa, dicha con lo que se elige en ella. De aquí sale siempre una que funciona. */
interface Elegido {
  readonly lineas: number;
  readonly vias: number;
  readonly bytesPorLinea: number;
  readonly reemplazo: Reemplazo;
  readonly escritura: Escritura;
  readonly reserva: boolean;
  readonly segundo: SegundoNivel;
}

/** El segundo nivel mide el doble que el primero y tiene cuatro vías, o menos si no caben. */
const VIAS_DEL_SEGUNDO = 4;

function elegidoEn({ carriles: [{ cache }] }: Mesa): Elegido {
  const [primero, segundo] = cache.niveles;
  return {
    lineas: lineasDe(primero),
    vias: primero.vias,
    bytesPorLinea: primero.bytesPorLinea,
    reemplazo: primero.reemplazo,
    escritura: primero.escritura,
    reserva: primero.reservaEnEscritura,
    segundo: segundo?.inclusion ?? 'ninguno',
  };
}

function montar(mesa: Mesa, cambios: Partial<Elegido>): Mesa {
  const elegido = { ...elegidoEn(mesa), ...cambios };
  const { lineas, bytesPorLinea, reemplazo, segundo } = elegido;
  // Lo que un nivel exclusivo guarda es lo que echa el de encima, y eso pide escritura diferida en los dos.
  const escritura = segundo === 'exclusiva' ? 'diferida' : elegido.escritura;
  const nivel: Nivel = {
    nombre: 'L1d',
    bytes: lineas * bytesPorLinea,
    vias: Math.min(elegido.vias, lineas),
    bytesPorLinea,
    reemplazo,
    escritura,
    reservaEnEscritura: segundo === 'exclusiva' || elegido.reserva,
  };
  const [carril] = mesa.carriles;
  const { l1, l2, memoria } = DREPPER.latencias;
  return {
    ...mesa,
    latencias: segundo === 'ninguno' ? [l1, memoria] : [l1, l2, memoria],
    carriles: [
      {
        ...carril,
        cache: {
          ...carril.cache,
          niveles:
            segundo === 'ninguno'
              ? [nivel]
              : [
                  nivel,
                  {
                    ...nivel,
                    nombre: 'L2',
                    bytes: 2 * nivel.bytes,
                    vias: Math.min(VIAS_DEL_SEGUNDO, 2 * lineas),
                    inclusion: segundo,
                  },
                ],
        },
      },
    ],
  };
}

interface Opcion<Valor> {
  readonly valor: string;
  readonly rotulo: string;
  readonly pone: Valor;
}

/** Un ajuste que elige entre unas pocas cosas, cada una con lo que cambia en la mesa. */
function elegir<Valor>(
  id: string,
  rotulo: string,
  ayuda: string,
  opciones: readonly Opcion<Valor>[],
  leer: (mesa: Mesa) => string,
  poner: (mesa: Mesa, valor: Valor) => Mesa,
): Ajuste<Mesa> {
  return {
    clase: 'elegir',
    id,
    rotulo,
    ayuda,
    opciones: opciones.map(({ valor, rotulo: suyo }) => ({ valor, rotulo: suyo })),
    leer,
    poner: (mesa, valor) => {
      const opcion = opciones.find((una) => una.valor === valor);
      return opcion === undefined ? mesa : poner(mesa, opcion.pone);
    },
  };
}

const numeros = (cuantos: readonly number[], escribir: (n: number) => string): readonly Opcion<number>[] =>
  cuantos.map((n) => ({ valor: String(n), rotulo: escribir(n), pone: n }));

const LADO = 8;

/** Los elementos de la lista que se pueden pedir, y las lecturas con las que se empieza a elegir. */
const ELEMENTOS = 64;
const DE_MUESTRA = [3, 5, 35, 10, 5] as const;

const PROGRAMAS: readonly Opcion<Programa>[] = [
  {
    valor: 'columnas',
    rotulo: 'Suma por columnas',
    pone: { tipo: 'sumar-matriz', orden: 'columnas', filas: LADO, columnas: LADO },
  },
  {
    valor: 'filas',
    rotulo: 'Suma por filas',
    pone: { tipo: 'sumar-matriz', orden: 'filas', filas: LADO, columnas: LADO },
  },
  {
    valor: 'punteros',
    rotulo: 'Sigue una lista',
    pone: { tipo: 'seguir-punteros', nodos: 16, bytesPorNodo: 64, semilla: 3 },
  },
  { valor: 'acumular', rotulo: 'Escribe el total', pone: { tipo: 'acumular', elementos: 8 } },
  {
    valor: 'lecturas',
    rotulo: 'Lee lo que digas',
    pone: { tipo: 'leer-estos', elementos: ELEMENTOS, indices: DE_MUESTRA },
  },
];

const programaDe = ({ carriles: [{ programa }] }: Mesa): Programa => programa;

const conPrograma = (mesa: Mesa, programa: Programa): Mesa => {
  const [carril] = mesa.carriles;
  return { ...mesa, carriles: [{ ...carril, programa }] };
};

function nombreDelPrograma(mesa: Mesa): string {
  const programa = programaDe(mesa);
  if (programa.tipo === 'sumar-matriz') return programa.orden;
  if (programa.tipo === 'seguir-punteros') return 'punteros';
  return programa.tipo === 'acumular' ? 'acumular' : 'lecturas';
}

const LECTURAS = 40;

function leerLecturas(escrito: string): readonly number[] | { readonly error: string } {
  const trozos = escrito.split(/[\s,;]+/u).filter((trozo) => trozo !== '');
  const malo = trozos.find((trozo) => !/^\d+$/u.test(trozo) || Number(trozo) >= ELEMENTOS);
  if (malo !== undefined) return { error: `«${literal(malo)}» no es un número del 0 al ${ELEMENTOS - 1}.` };
  if (trozos.length === 0) return { error: 'Escribe al menos un número.' };
  if (trozos.length > LECTURAS) return { error: `Caben ${LECTURAS} lecturas, y hay ${trozos.length}.` };
  return trozos.map(Number);
}

const RITMOS: readonly Opcion<Ritmo>[] = [
  { valor: 'movimiento', rotulo: 'Un movimiento', pone: 'movimiento' },
  { valor: 'acceso', rotulo: 'Un acceso', pone: 'acceso' },
  { valor: 'vuelta', rotulo: 'Una vuelta del bucle', pone: 'vuelta' },
];

const ESCRITURAS: readonly Opcion<Pick<Elegido, 'escritura' | 'reserva'>>[] = [
  { valor: 'diferida', rotulo: 'Se guarda aquí', pone: { escritura: 'diferida', reserva: true } },
  { valor: 'directa', rotulo: 'Baja en el acto', pone: { escritura: 'inmediata', reserva: true } },
  { valor: 'de-largo', rotulo: 'Pasa de largo', pone: { escritura: 'inmediata', reserva: false } },
];

export const ajustes: readonly Ajuste<Mesa>[] = [
  elegir(
    'programa',
    'El programa',
    'Qué datos pide y en qué orden.',
    PROGRAMAS,
    nombreDelPrograma,
    conPrograma,
  ),
  {
    clase: 'texto',
    id: 'lecturas',
    rotulo: 'Qué elementos lee',
    ayuda: `Sus números, del 0 al ${ELEMENTOS - 1}, separados por espacios.`,
    renglones: 2,
    disponible: (mesa) => programaDe(mesa).tipo === 'leer-estos',
    leer: (mesa) => {
      const programa = programaDe(mesa);
      return (programa.tipo === 'leer-estos' ? programa.indices : DE_MUESTRA).join(' ');
    },
    poner: (mesa, escrito) => {
      const indices = leerLecturas(escrito);
      return 'error' in indices
        ? indices
        : conPrograma(mesa, { tipo: 'leer-estos', elementos: ELEMENTOS, indices });
    },
  },
  elegir(
    'lineas',
    'Líneas que caben',
    'En la L1d. En la L2, si la hay, caben el doble.',
    numeros([2, 4, 8, 16], String),
    (mesa) => String(elegidoEn(mesa).lineas),
    (mesa, lineas) => montar(mesa, { lineas }),
  ),
  elegir(
    'vias',
    'Vías de cada conjunto',
    'Si hay tantas como líneas, no hay conjuntos.',
    numeros([1, 2, 4, 8, 16], String),
    (mesa) => String(elegidoEn(mesa).vias),
    (mesa, vias) => montar(mesa, { vias, lineas: Math.max(vias, elegidoEn(mesa).lineas) }),
  ),
  elegir(
    'bytes',
    'Bytes de una línea',
    'Lo que se trae cada vez.',
    numeros([16, 32, 64], String),
    (mesa) => String(elegidoEn(mesa).bytesPorLinea),
    (mesa, bytesPorLinea) => montar(mesa, { bytesPorLinea }),
  ),
  elegir<Reemplazo>(
    'reemplazo',
    'Cuál sale si no hay sitio',
    'En los dos niveles.',
    [
      { valor: 'lru', rotulo: 'La que lleva más sin usarse', pone: 'lru' },
      { valor: 'fifo', rotulo: 'La que llegó antes', pone: 'fifo' },
      { valor: 'arbol', rotulo: 'La que diga un árbol de bits', pone: 'arbol' },
      { valor: 'azar', rotulo: 'Una por sorteo', pone: 'azar' },
    ],
    (mesa) => elegidoEn(mesa).reemplazo,
    (mesa, reemplazo) => montar(mesa, { reemplazo }),
  ),
  elegir(
    'escritura',
    'Lo que se escribe',
    'Se queda en la caché hasta que la línea sale, o baja también en el acto. Si pasa de largo, la línea no se trae para escribir en ella.',
    ESCRITURAS,
    (mesa) => {
      const { escritura, reserva } = elegidoEn(mesa);
      return escritura === 'diferida' ? 'diferida' : reserva ? 'directa' : 'de-largo';
    },
    // Con una L2 que solo guarda lo que sale de la L1d no se puede escribir de otra manera.
    (mesa, valor) =>
      montar(mesa, {
        ...valor,
        ...(valor.escritura === 'inmediata' && elegidoEn(mesa).segundo === 'exclusiva'
          ? { segundo: 'no-inclusiva' }
          : {}),
      }),
  ),
  elegir<SegundoNivel>(
    'segundo',
    'La L2',
    'Qué guarda de lo que hay en la L1d.',
    [
      { valor: 'ninguno', rotulo: 'No hay', pone: 'ninguno' },
      { valor: 'inclusiva', rotulo: 'Todo', pone: 'inclusiva' },
      { valor: 'exclusiva', rotulo: 'Solo lo que sale de ella', pone: 'exclusiva' },
      { valor: 'no-inclusiva', rotulo: 'Ni una cosa ni la otra', pone: 'no-inclusiva' },
    ],
    (mesa) => elegidoEn(mesa).segundo,
    (mesa, segundo) => montar(mesa, { segundo }),
  ),
  elegir(
    'ritmo',
    'Cada paso es',
    'Cuánto avanza la historia de una vez.',
    RITMOS,
    ({ ritmo }) => ritmo,
    (mesa, ritmo) => ({ ...mesa, ritmo }),
  ),
];

/** Lo que escribe el lector, para que se distinga de lo que ya había. */
const VALOR_DEL_LECTOR = 99;

/**
 * Lo que el lector puede pedir a la caché con el programa parado: la línea de al lado, otra que va al mismo conjunto y
 * una escritura en el último dato. Solo donde está la caché sin conjuntos, que es donde se viene a probar.
 */
export function acciones({ configuracion, carriles }: EstadoDeMesa): readonly AccionDeMesa[] {
  const [carril] = carriles;
  const [configurado] = configuracion.carriles;
  if (!configuracion.gemela || carril?.enCurso !== null || carril.ultimo === null) {
    return [];
  }
  const [nivel] = configurado.cache.niveles;
  const { direccion } = carril.ultimo.peticion;
  const { celdas } = prepararPrograma(configurado.programa);
  const enEsa = (otra: number) =>
    celdas.find((celda) => otra >= celda.direccion && otra < celda.direccion + celda.bytes);
  const deUnConjunto = conjuntosDe(nivel) * nivel.bytesPorLinea;
  const lecturas = [...new Set([direccion + nivel.bytesPorLinea, direccion + deUnConjunto])]
    .filter((otra) => enEsa(otra) !== undefined)
    .map((otra) => ({ tipo: 'leer', carril: 0, direccion: otra }) as const);
  const ultima = enEsa(direccion);
  return ultima === undefined || ultima.esPuntero
    ? lecturas
    : [...lecturas, { tipo: 'escribir', carril: 0, direccion: ultima.direccion, valor: VALOR_DEL_LECTOR }];
}
