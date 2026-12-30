/**
 * Motor de la mesa `mapa`: un archivo de C a un lado y, al otro, el ejecutable y el proceso que salen de
 * él. Un guion va colocando declaraciones, proyectando segmentos y llamando a funciones. El lector puede
 * cambiar una declaración en cualquier momento, y todo se rehace hasta el mismo punto.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Invariante, Motor, Narracion, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  FUERA,
  PEDIDO,
  bytesDe,
  elementoDe,
  esAutomatico,
  escribirObjeto,
  objetosDe,
  porQueNoCompila,
} from './codigo.ts';
import type { Archivo, Objeto } from './codigo.ts';
import { SEGMENTOS, marcoDe } from './colocar.ts';
import type { Compilador, IdDeSegmento, Marco } from './colocar.ts';
import { contarCambio, contarPaso, describirPaso } from './narrar.ts';
import { examinarPieza, todasLasPiezas } from './piezas.ts';

export type Paso =
  /** El compilador y el enlazador deciden dónde va un objeto o una función. */
  | { readonly tipo: 'colocar'; readonly nombre: string }
  /** El cargador pone un segmento del archivo en la memoria del proceso. */
  | { readonly tipo: 'proyectar'; readonly segmento: IdDeSegmento }
  | { readonly tipo: 'llamar'; readonly funcion: string }
  | { readonly tipo: 'volver' }
  /** `pthread_create`. */
  | { readonly tipo: 'hilo'; readonly nombre: string };

export interface ConfiguracionDeMapa {
  readonly archivo: Archivo;
  readonly compilador: Compilador;
  readonly guion: readonly Paso[];
}

/** El marco de una función en marcha. */
export interface MarcoVivo extends Marco {
  readonly numero: number;
  readonly funcion: string;
  /** Dónde está su `%rbp`, contado desde el del primer marco: cero o negativo. */
  readonly base: number;
}

/** Un bloque de `malloc`. */
export interface Bloque {
  readonly numero: number;
  /** El puntero que lo recibió, y en qué marco estaba. */
  readonly puntero: string;
  readonly marco: number;
  readonly bytes: number;
}

export interface EstadoDeMapa extends ConfiguracionDeMapa {
  readonly hechos: number;
  /** Los objetos y las funciones que ya se han visto caer. */
  readonly colocados: readonly string[];
  readonly proyectados: readonly IdDeSegmento[];
  readonly marcos: readonly MarcoVivo[];
  /** Cuántas llamadas ha habido, para numerar los marcos. */
  readonly llamadas: number;
  readonly bloques: readonly Bloque[];
  /** Los hilos que ha creado el programa, además del principal. */
  readonly hilos: readonly string[];
}

/** Lo que se puede cambiar de una declaración sin escribirla de nuevo. */
export type Cambio =
  | { readonly que: 'constante'; readonly constante: boolean }
  | { readonly que: 'almacen'; readonly almacen: 'static' | 'hilo' | null }
  | { readonly que: 'valor'; readonly valor: Objeto['valor'] }
  | { readonly que: 'donde'; readonly donde: string }
  | { readonly que: 'cuantos'; readonly cuantos: number | null };

export type AccionDeMapa =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'cambiar'; readonly nombre: string; readonly cambio: Cambio };

export type SucesoDeMapa =
  | {
      readonly tipo: 'paso';
      readonly paso: Paso;
      /** Cómo queda todo después de darlo: de ahí salen las frases. */
      readonly estado: EstadoDeMapa;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'cambia';
      readonly antes: Objeto;
      readonly ahora: Objeto;
      readonly compilador: Compilador;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-procede'; readonly porque: string };

function llamar(estado: EstadoDeMapa, funcion: string): EstadoDeMapa {
  const { archivo, compilador, marcos, llamadas, bloques } = estado;
  const quienLlama = marcos.at(-1);
  const numero = llamadas + 1;
  // Debajo de lo que reservó quien llama van la dirección de retorno y el `%rbp` guardado.
  const base = quienLlama === undefined ? 0 : quienLlama.base - quienLlama.reserva - 16;
  const pedidos = objetosDe(archivo, funcion).locales.filter(
    ({ tipo, valor, almacen }) => tipo === 'puntero' && valor === 'otro' && almacen === undefined,
  );
  return {
    ...estado,
    llamadas: numero,
    marcos: [...marcos, { ...marcoDe(archivo, funcion, compilador), numero, funcion, base }],
    bloques: [
      ...bloques,
      ...pedidos.map(({ nombre }, lugar) => ({
        numero: bloques.length + lugar + 1,
        puntero: nombre,
        marco: numero,
        bytes: PEDIDO,
      })),
    ],
  };
}

function dar(estado: EstadoDeMapa, paso: Paso): EstadoDeMapa {
  const siguiente = { ...estado, hechos: estado.hechos + 1 };
  switch (paso.tipo) {
    case 'colocar':
      return { ...siguiente, colocados: [...estado.colocados, paso.nombre] };
    case 'proyectar':
      return { ...siguiente, proyectados: [...estado.proyectados, paso.segmento] };
    case 'llamar':
      return llamar(siguiente, paso.funcion);
    case 'volver':
      return { ...siguiente, marcos: estado.marcos.slice(0, -1) };
    case 'hilo':
      return { ...siguiente, hilos: [...estado.hilos, paso.nombre] };
  }
}

/**
 * Lo que tiene sitio en el ejecutable y no lo coloca ningún paso del guion está puesto desde el principio. Así, una
 * local que el lector convierte en `static` cae en su sección al momento.
 */
const sinPaso = ({ archivo: { objetos, funciones }, guion }: ConfiguracionDeMapa): readonly string[] =>
  [...funciones, ...objetos.filter((objeto) => !esAutomatico(objeto))]
    .map(({ nombre }) => nombre)
    .filter((nombre) => !guion.some((paso) => paso.tipo === 'colocar' && paso.nombre === nombre));

const iniciar = (configuracion: ConfiguracionDeMapa): EstadoDeMapa => ({
  ...configuracion,
  hechos: 0,
  colocados: sinPaso(configuracion),
  proyectados: [],
  marcos: [],
  llamadas: 0,
  bloques: [],
  hilos: [],
});

const distintas = (antes: EstadoDeMapa, ahora: EstadoDeMapa): readonly IdPieza[] =>
  [...new Set([...todasLasPiezas(antes).keys(), ...todasLasPiezas(ahora).keys()])].filter((id) =>
    haCambiado(examinarPieza(antes, id), examinarPieza(ahora, id)),
  );

/** El objeto con el cambio puesto. */
function cambiar(objeto: Objeto, cambio: Cambio): Objeto {
  const { almacen, cuantos, ...resto } = objeto;
  const conAlmacen = almacen === undefined ? {} : { almacen };
  const conCuantos = cuantos === undefined ? {} : { cuantos };
  switch (cambio.que) {
    case 'constante':
      return { ...objeto, constante: cambio.constante };
    case 'valor':
      return { ...objeto, valor: cambio.valor };
    case 'donde':
      return { ...objeto, donde: cambio.donde };
    case 'almacen':
      return { ...resto, ...conCuantos, ...(cambio.almacen === null ? {} : { almacen: cambio.almacen }) };
    case 'cuantos':
      return { ...resto, ...conAlmacen, ...(cambio.cuantos === null ? {} : { cuantos: cambio.cuantos }) };
  }
}

type Cambiado = { readonly antes: Objeto; readonly ahora: Objeto } | { readonly porque: string };

function probarCambio(
  { archivo }: EstadoDeMapa,
  { nombre, cambio }: Extract<AccionDeMapa, { tipo: 'cambiar' }>,
): Cambiado {
  const antes = archivo.objetos.find((uno) => uno.nombre === nombre);
  if (antes === undefined) return { porque: `En este archivo no se declara ningún \`${nombre}\`` };
  if (
    cambio.que === 'donde' &&
    cambio.donde !== FUERA &&
    !archivo.funciones.some((funcion) => funcion.nombre === cambio.donde)
  ) {
    return { porque: `En este archivo no hay ninguna función \`${cambio.donde}\`` };
  }
  const ahora = cambiar(antes, cambio);
  if (escribirObjeto(antes) === escribirObjeto(ahora) && antes.donde === ahora.donde) {
    return { porque: `\`${nombre}\` ya está así` };
  }
  const porque = porQueNoCompila(ahora);
  return porque === null ? { antes, ahora } : { porque };
}

const seHaAcabado = ({ guion, hechos }: EstadoDeMapa): boolean => hechos >= guion.length;

function reducir(estado: EstadoDeMapa, accion: AccionDeMapa): Transicion<EstadoDeMapa, SucesoDeMapa> {
  if (accion.tipo === 'avanzar') {
    const paso = estado.guion[estado.hechos];
    if (paso === undefined) {
      return { estado, sucesos: [{ tipo: 'no-procede', porque: 'Ya está todo en su sitio' }] };
    }
    const ahora = dar(estado, paso);
    return {
      estado: ahora,
      sucesos: [{ tipo: 'paso', paso, estado: ahora, piezas: distintas(estado, ahora) }],
    };
  }
  const cambio = probarCambio(estado, accion);
  if ('porque' in cambio) return { estado, sucesos: [{ tipo: 'no-procede', porque: cambio.porque }] };
  const { antes, ahora } = cambio;
  const { archivo, compilador, guion, hechos } = estado;
  const objetos = archivo.objetos.map((uno) => (uno === antes ? ahora : uno));
  const rehecho = guion
    .slice(0, hechos)
    .reduce(dar, iniciar({ archivo: { ...archivo, objetos }, compilador, guion }));
  return {
    estado: rehecho,
    sucesos: [{ tipo: 'cambia', antes, ahora, compilador, piezas: distintas(estado, rehecho) }],
  };
}

function describir(accion: AccionDeMapa, estado: EstadoDeMapa): string {
  if (accion.tipo === 'avanzar') {
    const paso = estado.guion[estado.hechos];
    return paso === undefined ? 'Ya está todo en su sitio' : describirPaso(paso);
  }
  const cambio = probarCambio(estado, accion);
  return 'porque' in cambio ? cambio.porque : `Escribir \`${escribirObjeto(cambio.ahora)}\``;
}

function narrar(suceso: SucesoDeMapa): Narracion {
  switch (suceso.tipo) {
    case 'no-procede':
      return { texto: `${suceso.porque}.`, piezas: [] };
    case 'cambia':
      return {
        texto: contarCambio(suceso.antes, suceso.ahora, suceso.compilador),
        categoria: 'implementacion',
        piezas: suceso.piezas,
      };
    case 'paso':
      return {
        texto: contarPaso(suceso.paso, suceso.estado),
        categoria: 'implementacion',
        piezas: suceso.piezas,
      };
  }
}

/** Los objetos de un marco no se pisan, no se salen de lo reservado y están donde pide su tipo. */
const marcoEnOrden =
  ({ archivo }: EstadoDeMapa) =>
  ({ objetos, reserva }: MarcoVivo): boolean => {
    const enOrden = objetos.toSorted((uno, otro) => uno.desde - otro.desde);
    return enOrden.every(({ nombre, desde, bytes }, lugar) => {
      const suyo = archivo.objetos.find((uno) => uno.nombre === nombre);
      const tope = enOrden[lugar + 1]?.desde ?? 0;
      return (
        suyo !== undefined &&
        bytes === bytesDe(suyo) &&
        desde % elementoDe(suyo.tipo).alineacion === 0 &&
        desde >= -reserva &&
        desde + bytes <= tope
      );
    });
  };

const invariantes: readonly Invariante<EstadoDeMapa>[] = [
  {
    nombre: 'En un marco nada se pisa y todo está alineado',
    seCumple: (estado) => estado.marcos.every(marcoEnOrden(estado)),
  },
  {
    nombre: 'Cada marco empieza justo debajo del de quien lo llamó',
    seCumple: ({ marcos }) =>
      marcos.every(({ base }, lugar) => {
        const quienLlama = marcos[lugar - 1];
        return quienLlama === undefined ? base === 0 : base === quienLlama.base - quienLlama.reserva - 16;
      }),
  },
  {
    nombre: 'Cuando acaba el guion, todo lo que no va a la pila está en el ejecutable',
    seCumple: (estado) => {
      const { objetos, funciones } = estado.archivo;
      const conSitio = [...funciones, ...objetos.filter((objeto) => !esAutomatico(objeto))];
      return !seHaAcabado(estado) || conSitio.every(({ nombre }) => estado.colocados.includes(nombre));
    },
  },
  {
    nombre: 'Los segmentos están en la memoria en el mismo orden que en el archivo',
    seCumple: ({ proyectados }) =>
      proyectados.every((uno, lugar) => SEGMENTOS.findIndex(({ id }) => id === uno) === lugar),
  },
];

export const motorDeMapa: Motor<ConfiguracionDeMapa, EstadoDeMapa, AccionDeMapa, SucesoDeMapa> = {
  id: 'lab04/mapa',
  iniciar,
  reducir,
  siguiente: (estado) => (seHaAcabado(estado) ? null : { tipo: 'avanzar' }),
  describir,
  narrar,
  piezas: () => ['codigo', 'ejecutable', 'proceso'],
  examinar: examinarPieza,
  invariantes,
};
