/**
 * Un AllReduce ronda a ronda. Cada tarjeta tiene un vector del mismo tamaño, y al acabar todas tienen la suma.
 *
 * De los números no se guarda el valor, sino de qué tarjetas vienen: es lo que hay que mirar para saber si a un
 * trozo le falta algo. En una ronda, los mensajes van a la vez y ninguna tarjeta manda ni recibe más de uno, así
 * que la ronda dura lo que un mensaje.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { bytesPorMensaje, cruceDe, enBytes, enTiempo, rondasDe, sumaDe, tiempoDe } from './cuenta.ts';
import type { Conexion, Reparto, Tiempo } from './cuenta.ts';

export interface Configuracion extends Reparto, Conexion {
  /** Lo que pone cada tarjeta. */
  readonly bytes: number;
  /** Enseña también lo que tardarían las tres maneras con otros tamaños. */
  readonly conOtrosTamanos: boolean;
  /** Los microsegundos que mide la regla, para que dos historias se comparen con la misma. `null`: lo que dure esta. */
  readonly regla: number | null;
}

/** De qué tarjetas lleva sumado algo un trozo: un bit por tarjeta. */
export type Sumadas = number;

export interface Mensaje {
  readonly de: number;
  readonly a: number;
  /** El trozo que lleva; `null` si es el vector entero. */
  readonly trozo: number | null;
  /** Quien lo recibe lo suma a lo suyo, o lo guarda encima. */
  readonly para: 'sumar' | 'guardar';
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly rondas: number;
  /** De cada tarjeta, sus trozos. */
  readonly tarjetas: readonly (readonly Sumadas[])[];
  /** Los mensajes de la última ronda. */
  readonly ultimos: readonly Mensaje[];
  /** Los mensajes que ha mandado cada tarjeta. */
  readonly mandados: readonly number[];
  /** Algún mensaje ha sumado una tarjeta que ya estaba sumada. */
  readonly repetida: boolean;
}

export interface Accion {
  readonly tipo: 'ronda';
}

export type Suceso =
  | {
      readonly tipo: 'ronda';
      readonly mensajes: readonly Mensaje[];
      readonly bytes: number;
      readonly dura: number;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'acabado'; readonly tarjetas: number };

export const idDeTarjeta = (numero: number): IdPieza => `tarjeta-${String(numero)}`;

const hasta = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);

/** Los bits de todas las tarjetas: un trozo que los tiene está acabado. */
export const todas = (tarjetas: number): Sumadas => 2 ** tarjetas - 1;

export const cuantasLleva = (sumadas: Sumadas): number =>
  hasta(8).filter((numero) => (sumadas & (1 << numero)) !== 0).length;

function iniciar(configuracion: Configuracion): Estado {
  const numeros = hasta(configuracion.tarjetas);
  return {
    configuracion,
    rondas: 0,
    tarjetas: numeros.map((numero) => numeros.map(() => 1 << numero)),
    ultimos: [],
    mandados: numeros.map(() => 0),
    repetida: false,
  };
}

/** Cada una manda un trozo a la siguiente. En la primera vuelta se suman, y en la segunda se reparten acabados. */
function rondaDelAnillo(tarjetas: number, ronda: number): readonly Mensaje[] {
  const sumando = ronda < tarjetas - 1;
  const ya = sumando ? ronda + 1 : ronda - (tarjetas - 1);
  return hasta(tarjetas).map((de) => ({
    de,
    a: (de + 1) % tarjetas,
    trozo: (de - ya + tarjetas) % tarjetas,
    para: sumando ? 'sumar' : 'guardar',
  }));
}

/** Por parejas, cada vez con la mitad de tarjetas, hasta que la 0 lo tiene todo. Después, el camino de vuelta. */
function rondaDelArbol(tarjetas: number, ronda: number): readonly Mensaje[] {
  const niveles = Math.log2(tarjetas);
  const sumando = ronda < niveles;
  const lejos = 2 ** (sumando ? ronda : 2 * niveles - 1 - ronda);
  return hasta(tarjetas / (2 * lejos)).map((pareja) => {
    const cerca = pareja * 2 * lejos;
    return sumando
      ? { de: cerca + lejos, a: cerca, trozo: null, para: 'sumar' }
      : { de: cerca, a: cerca + lejos, trozo: null, para: 'guardar' };
  });
}

/** La 0 recibe los vectores uno a uno, y luego manda la suma, también una a una. */
function rondaConLa0(tarjetas: number, ronda: number): readonly Mensaje[] {
  const sumando = ronda < tarjetas - 1;
  const otra = 1 + (ronda % (tarjetas - 1));
  return [
    sumando
      ? { de: otra, a: 0, trozo: null, para: 'sumar' }
      : { de: 0, a: otra, trozo: null, para: 'guardar' },
  ];
}

const RONDAS = { anillo: rondaDelAnillo, arbol: rondaDelArbol, 'todas-a-la-0': rondaConLa0 } as const;

function mensajesDe({ configuracion, rondas }: Estado): readonly Mensaje[] {
  if (rondas >= rondasDe(configuracion)) return [];
  return RONDAS[configuracion.manera](configuracion.tarjetas, rondas);
}

export const tiempoGastado = ({ configuracion, rondas }: Estado): Tiempo =>
  tiempoDe(configuracion, configuracion, configuracion.bytes, rondas);

const leToca = ({ trozo }: Mensaje, numero: number): boolean => trozo === null || trozo === numero;

function pasarRonda(antes: Estado): Transicion<Estado, Suceso> {
  const { configuracion, rondas, tarjetas, mandados } = antes;
  const mensajes = mensajesDe(antes);
  if (mensajes.length === 0)
    return { estado: antes, sucesos: [{ tipo: 'acabado', tarjetas: configuracion.tarjetas }] };
  let { repetida } = antes;
  const despues = tarjetas.map((trozos, numero) => {
    const llega = mensajes.find(({ a }) => a === numero);
    if (llega === undefined) return trozos;
    return trozos.map((habia, trozo) => {
      if (!leToca(llega, trozo)) return habia;
      const trae = tarjetas[llega.de]?.[trozo] ?? 0;
      if (llega.para === 'guardar') return trae;
      if ((habia & trae) !== 0) repetida = true;
      return habia | trae;
    });
  });
  const estado: Estado = {
    configuracion,
    rondas: rondas + 1,
    tarjetas: despues,
    ultimos: mensajes,
    mandados: mandados.map((suyos, numero) => suyos + mensajes.filter(({ de }) => de === numero).length),
    repetida,
  };
  const suceso: Suceso = {
    tipo: 'ronda',
    mensajes,
    bytes: bytesPorMensaje(configuracion, configuracion.bytes),
    dura: sumaDe(tiempoDe(configuracion, configuracion, configuracion.bytes, 1)),
    piezas: cambiadas(antes, estado),
  };
  return { estado, sucesos: [suceso] };
}

const enumerar = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.slice(-1).join('')}`;

const lasTarjetas = (numeros: readonly number[]): string =>
  numeros.length === 1 ? `la tarjeta ${numeros.join('')}` : `las tarjetas ${enumerar(numeros.map(String))}`;

const conMayuscula = (frase: string): string => frase.charAt(0).toUpperCase() + frase.slice(1);

/** Quién manda qué a quién, sin punto final. */
function contarMensajes(mensajes: readonly Mensaje[], bytes: number): string {
  const [primero] = mensajes;
  if (primero === undefined) return 'No queda nada que mandar';
  const { trozo, para } = primero;
  if (trozo !== null)
    return para === 'sumar'
      ? `Cada tarjeta manda un trozo de ${enBytes(bytes)} a la siguiente, que lo suma al suyo`
      : `Cada tarjeta manda un trozo acabado, de ${enBytes(bytes)}, a la siguiente, que se lo guarda`;
  const de = lasTarjetas(mensajes.map((mensaje) => mensaje.de));
  const a = enumerar(mensajes.map((mensaje) => `la ${String(mensaje.a)}`));
  const varias = mensajes.length > 1;
  const que = para === 'sumar' ? 'su vector entero' : 'la suma entera';
  const y =
    para === 'sumar'
      ? varias
        ? 'que lo suman'
        : 'que lo suma'
      : varias
        ? 'que la guardan'
        : 'que la guarda';
  return `${conMayuscula(de)} ${varias ? 'mandan' : 'manda'} ${que}, de ${enBytes(bytes)}, a ${a}, ${y}`;
}

const tarjetasDe = ({ configuracion: { tarjetas } }: Estado): readonly IdPieza[] =>
  hasta(tarjetas).map(idDeTarjeta);

const piezasDe = (estado: Estado): readonly IdPieza[] => [
  ...tarjetasDe(estado),
  'tiempo',
  ...(estado.configuracion.conOtrosTamanos ? ['otros-tamanos'] : []),
];

const NOMBRES: Readonly<Record<Configuracion['manera'], string>> = {
  anillo: 'En anillo',
  arbol: 'En árbol',
  'todas-a-la-0': 'Todas a la 0',
};

const GANA: Readonly<Record<Configuracion['manera'], string>> = {
  anillo: 'el anillo',
  arbol: 'el árbol',
  'todas-a-la-0': 'pasar todo por la 0',
};

/** Lo que tarda cada manera con este tamaño, de la más rápida a la más lenta. */
export function clasificacion({ configuracion }: Estado): readonly {
  readonly manera: Configuracion['manera'];
  readonly nombre: string;
  readonly micros: number;
}[] {
  return (['anillo', 'arbol', 'todas-a-la-0'] as const)
    .map((manera) => ({
      manera,
      nombre: NOMBRES[manera],
      micros: sumaDe(tiempoDe({ ...configuracion, manera }, configuracion, configuracion.bytes)),
    }))
    .toSorted((una, otra) => una.micros - otra.micros);
}

function examinarTarjeta(estado: Estado, numero: number): PiezaViva | null {
  const { configuracion, tarjetas, ultimos, mandados } = estado;
  const trozos = tarjetas[numero];
  if (trozos === undefined) return null;
  const acabados = trozos.filter((sumadas) => sumadas === todas(configuracion.tarjetas)).length;
  const lleva = trozos.map(cuantasLleva);
  return {
    id: idDeTarjeta(numero),
    padre: null,
    nombre: `Tarjeta ${String(numero)}`,
    valor:
      acabados === trozos.length
        ? 'tiene la suma'
        : `${String(acabados)} de ${String(trozos.length)} trozos acabados`,
    explicacion: `Un trozo está acabado cuando lleva sumadas las ${String(trozos.length)} tarjetas. Los de esta llevan ${enumerar(lleva.map(String))}.`,
    cifras: [
      {
        nombre: 'Ha mandado',
        valor: enBytes((mandados[numero] ?? 0) * bytesPorMensaje(configuracion, configuracion.bytes)),
        categoria: 'ilustracion',
      },
    ],
    partes: [],
    relaciones: ultimos
      .filter(({ de }) => de === numero)
      .map(({ a, trozo, para }) => ({
        tipo: 'alimenta',
        hacia: idDeTarjeta(a),
        explicacion: `Le acaba de mandar ${trozo === null ? 'el vector entero' : `el trozo ${String(trozo)}`} para ${para === 'sumar' ? 'que lo sume' : 'que lo guarde'}.`,
      })),
  };
}

function examinarTiempo(estado: Estado, id: IdPieza): PiezaViva | null {
  const { configuracion, rondas } = estado;
  const { latencia, caudal, bytes } = configuracion;
  const { fijo, pasar } = tiempoGastado(estado);
  const comun = { id, padre: 'tiempo', partes: [], relaciones: [] } as const;
  const cuantas = rondas === 1 ? 'Ha habido 1 ronda' : `Ha habido ${String(rondas)} rondas`;
  switch (id) {
    case 'tiempo':
      return {
        ...comun,
        padre: null,
        nombre: 'Tiempo',
        valor: enTiempo(fijo + pasar),
        explicacion: `${cuantas}. En cada una hay un tiempo fijo y lo que tardan en pasar los bytes.`,
        partes: ['tiempo-fijo', 'tiempo-de-pasar'],
      };
    case 'tiempo-fijo':
      return {
        ...comun,
        nombre: 'Fijo',
        valor: enTiempo(fijo),
        explicacion: `Un mensaje cuesta ${enTiempo(latencia)} aunque vaya vacío. ${cuantas}.`,
      };
    case 'tiempo-de-pasar':
      return {
        ...comun,
        nombre: 'Pasar los bytes',
        valor: enTiempo(pasar),
        explicacion: `Cada mensaje lleva ${enBytes(bytesPorMensaje(configuracion, bytes))}, y pasan ${escribirCaudal(caudal)}. ${cuantas}.`,
      };
    case 'otros-tamanos': {
      const orden = clasificacion(estado);
      return {
        ...comun,
        padre: null,
        nombre: 'Las tres maneras',
        valor: `con ${enBytes(bytes)} gana ${GANA[orden[0]?.manera ?? 'anillo']}`,
        explicacion: `Con vectores cortos manda el tiempo fijo, y gana quien da menos rondas. ${contarCruce(configuracion)}`,
        cifras: orden.map(({ nombre, micros }) => ({
          nombre,
          valor: enTiempo(micros),
          categoria: 'ilustracion',
        })),
      };
    }
    default:
      return null;
  }
}

/** Desde qué tamaño gana el anillo, si es que alguna vez pierde. */
function contarCruce(configuracion: Configuracion): string {
  const cruce = cruceDe(configuracion.tarjetas, configuracion);
  return cruce === 0
    ? 'Aquí el anillo no pierde con ningún tamaño.'
    : `A partir de ${enBytes(cruce)} manda lo que tardan en pasar los bytes, y gana el anillo.`;
}

const escribirCaudal = (caudal: number): string => `${String(caudal).replace('.', ',')} GB cada segundo`;

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'otros-tamanos' && !estado.configuracion.conOtrosTamanos) return null;
  const numero = tarjetasDe(estado).indexOf(id);
  return numero === -1 ? examinarTiempo(estado, id) : examinarTarjeta(estado, numero);
}

function cambiadas(antes: Estado, ahora: Estado): readonly IdPieza[] {
  return [...tarjetasDe(ahora), 'tiempo-fijo', 'tiempo-de-pasar'].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );
}

const sinRepetir = (numeros: readonly number[]): boolean => new Set(numeros).size === numeros.length;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-coste-de-un-allreduce',
  iniciar,
  reducir: pasarRonda,
  siguiente: (estado) => (mensajesDe(estado).length === 0 ? null : { tipo: 'ronda' }),
  describir: (_, estado) =>
    contarMensajes(mensajesDe(estado), bytesPorMensaje(estado.configuracion, estado.configuracion.bytes)),
  reloj: { momento: (estado) => sumaDe(tiempoGastado(estado)), describir: enTiempo },
  narrar: (suceso) =>
    suceso.tipo === 'acabado'
      ? { texto: `Las ${String(suceso.tarjetas)} tarjetas tienen ya la suma y no queda nada que mandar.` }
      : {
          texto: `${contarMensajes(suceso.mensajes, suceso.bytes)}. La ronda dura ${enTiempo(suceso.dura)}.`,
          piezas: suceso.piezas,
        },
  piezas: piezasDe,
  examinar,
  invariantes: [
    { nombre: 'ninguna tarjeta se suma dos veces', seCumple: ({ repetida }) => !repetida },
    {
      nombre: 'en una ronda, cada tarjeta manda un mensaje como mucho y recibe uno como mucho',
      seCumple: ({ ultimos }) =>
        sinRepetir(ultimos.map(({ de }) => de)) && sinRepetir(ultimos.map(({ a }) => a)),
    },
    {
      nombre: 'cuando no queda nada que mandar, todas tienen la suma entera',
      seCumple: (estado) =>
        mensajesDe(estado).length > 0 ||
        estado.tarjetas.every((trozos) => trozos.every((sumadas) => sumadas === todas(trozos.length))),
    },
  ],
};
