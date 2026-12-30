/**
 * Dos cosas sobre lo mismo. En la hilera, los trozos de tres fotos pasan intercalados por un cable y el lector dice cuál se
 * pierde: se ve a quién para en cada protocolo. En la carrera, seis conexiones de HTTP/1.1 y una de HTTP/2 traen la misma
 * página perdiendo unos cuantos de cada cien, y se ve qué hace cada ventana.
 */
import { crearAzar } from '#dominio/azar/azar.ts';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { carreraNueva, haAcabado, MEDIANAS, otraVuelta, RECURSOS, yaTiene } from './carrera.ts';
import type { Carrera, Corredor, Perdida, Tamano } from './carrera.ts';
import {
  avanzar,
  comoEsta,
  cuantosEsperan,
  elQueSale,
  fotoDe,
  FOTOS,
  fotosParadas,
  hanSalidoTodos,
  hileraNueva,
  lugarEnSuFoto,
  PROTOCOLOS,
  TROZOS,
  TROZOS_POR_FOTO,
} from './hilera.ts';
import type { Foto, Hilera, Protocolo } from './hilera.ts';

export type Configuracion =
  | { readonly modo: 'hilera'; readonly sePierden: readonly number[] }
  | {
      readonly modo: 'carrera';
      readonly tamano: Tamano;
      readonly perdida: Perdida;
      readonly semilla: number;
    };

export interface EnHilera {
  readonly modo: 'hilera';
  readonly hilera: Hilera;
}
export interface EnCarrera {
  readonly modo: 'carrera';
  readonly tamano: Tamano;
  readonly perdida: Perdida;
  readonly semilla: number;
  readonly carrera: Carrera;
  /** Las pérdidas con las que ya se ha acabado alguna carrera. De esas se dice cuánto se tarda. */
  readonly acabadas: readonly Perdida[];
}
export type Estado = EnHilera | EnCarrera;

export type Accion =
  | { readonly tipo: 'sigue' }
  /** Que se pierda el que sale ahora. */
  | { readonly tipo: 'pierde' }
  /** Otra carrera, perdiendo otros tantos. */
  | { readonly tipo: 'perdida'; readonly perdida: Perdida }
  /** La misma, con otro azar. */
  | { readonly tipo: 'otra' };

export type Suceso =
  | { readonly tipo: 'pasa'; readonly queda: EnHilera }
  | { readonly tipo: 'vuelta'; readonly antes: EnCarrera; readonly queda: EnCarrera }
  | { readonly tipo: 'empieza'; readonly queda: EnCarrera }
  | { readonly tipo: 'nada' };

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

export const NOMBRE_DE_PROTOCOLO: Readonly<Record<Protocolo, string>> = {
  http1: 'HTTP/1.1',
  http2: 'HTTP/2',
  http3: 'HTTP/3',
};
export const enTrozo = (trozo: number): string => `${fotoDe(trozo).toUpperCase()}${lugarEnSuFoto(trozo) + 1}`;
const enTrozos = (cuantos: number): string =>
  cuantos === 0 ? 'no espera ninguno' : cuantos === 1 ? 'espera un trozo' : `esperan ${cuantos} trozos`;
export const enTantos = (perdida: number): string => `${String(perdida * 100).replace('.', ',')}\u00A0%`;
const enVueltas = (cuantas: number): string => `${cuantas} ${cuantas === 1 ? 'vuelta' : 'vueltas'}`;
const enCodigo = (trozo: number): string => `\`${enTrozo(trozo)}\``;

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

/** Con recursos grandes son cientos de vueltas, y cada paso da diez. */
export const POR_PASO: Readonly<Record<Tamano, number>> = { pequenos: 1, grandes: 10 };
const hanAcabado = ({ seis, una }: Carrera): boolean => haAcabado(seis) && haAcabado(una);

const enLaSalida = ({
  tamano,
  perdida,
  semilla,
  acabadas,
}: Omit<EnCarrera, 'modo' | 'carrera'>): EnCarrera => ({
  modo: 'carrera',
  tamano,
  perdida,
  semilla,
  acabadas,
  carrera: carreraNueva(tamano, crearAzar(semilla)),
});

export const haTerminado = (estado: Estado): boolean =>
  estado.modo === 'hilera' ? hanSalidoTodos(estado.hilera) : hanAcabado(estado.carrera);

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const nada: Transicion<Estado, Suceso> = { estado, sucesos: [{ tipo: 'nada' }] };
  if (estado.modo === 'hilera') {
    const sale = elQueSale(estado.hilera);
    if (haTerminado(estado) || accion.tipo === 'perdida' || accion.tipo === 'otra') return nada;
    if (accion.tipo === 'pierde' && sale === null) return nada;
    const queda: EnHilera = { modo: 'hilera', hilera: avanzar(estado.hilera, accion.tipo === 'pierde') };
    return { estado: queda, sucesos: [{ tipo: 'pasa', queda }] };
  }
  switch (accion.tipo) {
    case 'pierde':
      return nada;
    case 'perdida':
    case 'otra': {
      const queda = enLaSalida(
        accion.tipo === 'otra'
          ? { ...estado, semilla: estado.semilla + 1 }
          : { ...estado, perdida: accion.perdida },
      );
      return { estado: queda, sucesos: [{ tipo: 'empieza', queda }] };
    }
    case 'sigue': {
      if (haTerminado(estado)) return nada;
      let { carrera } = estado;
      for (let i = 0; i < POR_PASO[estado.tamano] && !hanAcabado(carrera); i += 1)
        carrera = otraVuelta(carrera, estado.tamano, estado.perdida);
      const { acabadas, perdida } = estado;
      const queda: EnCarrera = {
        ...estado,
        carrera,
        acabadas: hanAcabado(carrera) && !acabadas.includes(perdida) ? [...acabadas, perdida] : acabadas,
      };
      return { estado: queda, sucesos: [{ tipo: 'vuelta', antes: estado, queda }] };
    }
  }
}

/* — Lo que se cuenta ————————————————————————————————————————————————————————— */

/** Lo que pasa cuando vuelve uno perdido. Puede faltar otro todavía, o no haber nada detrás. */
function narrarVuelve(hilera: Hilera, trozo: number): string {
  const vuelve = `Vuelve ${enCodigo(trozo)}.`;
  if (comoEsta(hilera, 'http2', trozo) === 'espera')
    return `${vuelve} Con HTTP/2 se queda guardado, porque delante falta otro.`;
  const siguen = cuantosEsperan(hilera, 'http2');
  const soltados = cuantosEsperan({ ...hilera, cable: hilera.cable.slice(0, -1) }, 'http2') - siguen;
  if (siguen > 0)
    return soltados > 0
      ? `${vuelve} Con HTTP/2, TCP entrega ${soltados === 1 ? 'el que venía' : `los ${soltados} que venían`} detrás y se para otra vez, porque falta otro.`
      : `${vuelve} Con HTTP/2 no se mueve nada más, porque falta otro.`;
  if (soltados === 0) return `${vuelve} Detrás no había nada esperando.`;
  return `${vuelve} Con HTTP/2, TCP entrega de golpe ${soltados === 1 ? 'el que tenía guardado' : `los ${soltados} que tenía guardados`}.`;
}

function narrarPaso({ hilera }: EnHilera): string {
  const paso = hilera.cable.at(-1) ?? null;
  if (paso === null) return 'No sale nada. Falta por volver el que se perdió.';
  const { trozo, llega, repetido } = paso;
  const quien = `la foto ${fotoDe(trozo).toUpperCase()}`;
  if (!llega)
    return `Se pierde ${enCodigo(trozo)}, de ${quien}${repetido ? ', otra vez' : ''}. Hay que mandarlo de nuevo, y tardará una vuelta.`;
  if (repetido) return narrarVuelve(hilera, trozo);
  const espera = PROTOCOLOS.filter((protocolo) => comoEsta(hilera, protocolo, trozo) === 'espera');
  if (espera.length === 0) return `Llega ${enCodigo(trozo)}, y los tres se lo dan al navegador.`;
  return espera.length === PROTOCOLOS.length
    ? `Llega ${enCodigo(trozo)}. Es de la misma foto que el que falta, y espera en los tres.`
    : `Llega ${enCodigo(trozo)}. HTTP/1.1 y HTTP/3 se lo dan al navegador. Con HTTP/2 se queda guardado, porque TCP no entrega nada hasta que vuelva el que falta.`;
}

const sumaDe = ({ conexiones }: Corredor): number =>
  conexiones.reduce((suma, { perdio }) => suma + perdio, 0);

function narrarVuelta(antes: EnCarrera, { carrera, tamano }: EnCarrera): string {
  const { seis, una } = carrera;
  const van = Math.max(seis.vueltas, una.vueltas);
  const [ventana] = una.conexiones;
  const frenadas = seis.conexiones.filter(({ perdio }) => perdio > 0).length;
  const lasSeis = haAcabado(antes.carrera.seis)
    ? 'Las seis ya habían acabado.'
    : haAcabado(seis)
      ? `Las seis acaban en ${enVueltas(seis.vueltas)}.`
      : frenadas === 0
        ? 'De las seis no se frena ninguna.'
        : frenadas === 1
          ? 'De las seis se frena una, y las otras cinco siguen.'
          : `De las seis se frenan ${frenadas}.`;
  const laUna = haAcabado(antes.carrera.una)
    ? 'La única ya había acabado.'
    : haAcabado(una)
      ? `La única acaba en ${enVueltas(una.vueltas)}.`
      : sumaDe(una) === 0
        ? `La única tiene la ventana en ${ventana?.ventana ?? 0}.`
        : `La única pierde ${sumaDe(una)} y se frena entera, con la ventana en ${ventana?.ventana ?? 0}.`;
  return `${POR_PASO[tamano] === 1 ? `Vuelta ${van}.` : `Van ${van} vueltas.`} ${lasSeis} ${laUna}`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

const COMO_VA: Readonly<Record<Protocolo, string>> = {
  http1: 'Una conexión de TCP para cada foto. Lo que falta en una no para a las otras.',
  http2:
    'Una sola conexión de TCP para las tres. TCP no sabe de fotos y entrega los bytes en orden, así que espera todo lo que venía detrás.',
  http3: 'Una sola conexión, sobre QUIC, que sabe de qué foto es cada trozo. Espera solo la suya.',
};

function examinarHilera({ hilera }: EnHilera, id: string): PiezaViva | null {
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  if (id === 'cable') {
    const paso = hilera.cable.at(-1);
    return {
      ...suelta,
      nombre: 'El cable',
      valor:
        paso === undefined
          ? 'por empezar'
          : paso === null
            ? 'no pasa nada'
            : `${paso.llega ? 'pasa' : 'se pierde'} \`${enTrozo(paso.trozo)}\``,
      explicacion:
        'Los trozos de las tres fotos, intercalados. Por aquí pasa lo mismo en los tres protocolos.',
    };
  }
  const [grupo, foto] = id.split('/');
  const protocolo = PROTOCOLOS.find((uno) => uno === grupo);
  if (protocolo === undefined) return null;
  if (foto === undefined)
    return {
      ...suelta,
      nombre: NOMBRE_DE_PROTOCOLO[protocolo],
      valor: enTrozos(cuantosEsperan(hilera, protocolo)),
      explicacion: COMO_VA[protocolo],
      partes: FOTOS.map((una) => `${protocolo}/${una}`),
    };
  const suya = FOTOS.find((una) => una === foto);
  if (suya === undefined) return null;
  const como = trozosDe(suya).map((trozo) => comoEsta(hilera, protocolo, trozo));
  const cuantos = (uno: string): number => como.filter((este) => este === uno).length;
  const esperan = cuantos('espera');
  return {
    ...suelta,
    padre: protocolo,
    nombre: `La foto ${suya.toUpperCase()} con ${NOMBRE_DE_PROTOCOLO[protocolo]}`,
    valor: `${cuantos('entregado')} de ${TROZOS_POR_FOTO} trozos${esperan === 0 ? '' : `, y ${enTrozos(esperan)}`}`,
    explicacion: 'Lo que ya se puede ver, y lo que ha llegado y está guardado hasta que venga el que falta.',
  };
}
/** Los trozos de una foto, por su sitio en la hilera. */
export const trozosDe = (foto: Foto): readonly number[] =>
  Array.from({ length: TROZOS }, (_, trozo) => trozo).filter((trozo) => fotoDe(trozo) === foto);

function examinarCarrera({ carrera, tamano, perdida, acabadas }: EnCarrera, id: string): PiezaViva | null {
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  const { cuantos, segmentos } = RECURSOS[tamano];
  const [seis, una] = MEDIANAS[tamano][perdida];
  if (id === 'medianas')
    return {
      ...suelta,
      nombre: `Perdiendo el ${enTantos(perdida)}`,
      valor: acabadas.includes(perdida) ? `${seis} y ${enVueltas(una)}` : 'aún no se sabe',
      explicacion:
        'Se apunta al acabar una carrera. Es lo que tardan las seis y la única la mitad de las veces, o menos. Son las que salieron en el programa del capítulo, que lo hace 201 veces.',
    };
  if (id === 'seis' || id === 'una') {
    const corredor = id === 'seis' ? carrera.seis : carrera.una;
    return {
      ...suelta,
      nombre: id === 'seis' ? 'Seis conexiones de HTTP/1.1' : 'Una conexión de HTTP/2',
      valor: `${yaTiene(corredor, tamano)} de ${cuantos * segmentos} segmentos`,
      explicacion:
        id === 'seis'
          ? 'Cada una pide el recurso siguiente cuando acaba con el que tiene, y lleva su propia ventana. Si pierde algo, se frena ella sola.'
          : 'Todo está pedido desde el principio. Hay una ventana para todo, y cuando se pierde algo se parte por la mitad.',
    };
  }
  return null;
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-intercalar-flujos',
  iniciar: (configuracion) =>
    configuracion.modo === 'hilera'
      ? { modo: 'hilera', hilera: hileraNueva(configuracion.sePierden) }
      : enLaSalida({ ...configuracion, acabadas: [] }),
  reducir,
  siguiente: (estado) => (haTerminado(estado) ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    if (haTerminado(estado) && accion.tipo === 'sigue') return 'Ya ha llegado todo';
    switch (accion.tipo) {
      case 'sigue': {
        if (estado.modo === 'carrera')
          return POR_PASO[estado.tamano] === 1
            ? 'Da otra vuelta'
            : `Da otras ${POR_PASO[estado.tamano]} vueltas`;
        const sale = elQueSale(estado.hilera);
        return sale === null ? 'Espera un momento' : `Manda ${enCodigo(sale.trozo)}`;
      }
      case 'pierde': {
        const sale = estado.modo === 'hilera' && !haTerminado(estado) ? elQueSale(estado.hilera) : null;
        return sale === null ? 'No hay nada que perder' : `Pierde ${enCodigo(sale.trozo)}`;
      }
      case 'perdida':
        return `Pierde el ${enTantos(accion.perdida)}`;
      case 'otra':
        return 'Hazlo otra vez con otra suerte';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'pasa':
        return { texto: narrarPaso(suceso.queda), categoria: 'ilustracion' };
      case 'vuelta':
        return { texto: narrarVuelta(suceso.antes, suceso.queda), categoria: 'ilustracion' };
      case 'empieza':
        return { texto: `Otra carrera, perdiendo el ${enTantos(suceso.queda.perdida)} de los segmentos.` };
      case 'nada':
        return { texto: 'Aquí eso no cambia nada.' };
    }
  },
  piezas: (estado) => (estado.modo === 'hilera' ? ['cable', ...PROTOCOLOS] : ['medianas', 'seis', 'una']),
  examinar: (estado, id) =>
    estado.modo === 'hilera' ? examinarHilera(estado, id) : examinarCarrera(estado, id),
  invariantes: [
    {
      nombre: 'HTTP/1.1 y HTTP/3 no tienen parado nunca más que HTTP/2',
      seCumple: (estado) =>
        estado.modo !== 'hilera' ||
        (estado.hilera.siguiente >= 0 &&
          estado.hilera.siguiente <= TROZOS &&
          cuantosEsperan(estado.hilera, 'http3') <= cuantosEsperan(estado.hilera, 'http2')),
    },
    {
      nombre: 'una ventana no baja de dos, y nadie recibe más de lo que hay',
      seCumple: (estado) => {
        if (estado.modo !== 'carrera') return true;
        const { cuantos, segmentos } = RECURSOS[estado.tamano];
        return [estado.carrera.seis, estado.carrera.una].every(
          (corredor) =>
            corredor.conexiones.every(({ ventana, faltan }) => ventana >= 2 && faltan >= 0) &&
            yaTiene(corredor, estado.tamano) <= cuantos * segmentos,
        );
      },
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

/** Cuántos pasos dura una historia que no toca nadie. */
function cuantoDura(configuracion: Configuracion): number {
  let [estado, pasos] = [motor.iniciar(configuracion), 0];
  while (!haTerminado(estado)) {
    ({ estado } = reducir(estado, { tipo: 'sigue' }));
    pasos += 1;
  }
  return pasos;
}
const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => {
  const pasos = cuantoDura(datos.configuracion);
  return { ...datos, horizonte: pasos, fotogramas: [1, Math.ceil(pasos * 0.6), pasos] };
};
/** El segundo trozo de la foto A. */
const A2 = 3;

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'una-foto-pierde-un-paquete',
    titulo: 'Un trozo que no llega',
    invitacion:
      'Las tres fotos comparten el cable. Se va a perder un trozo de la A. Mira quién se queda esperando en cada protocolo, y pierde después el que tú quieras.',
    configuracion: { modo: 'hilera', sePierden: [A2] },
    prediccion: {
      pregunta: '¿Cuántas fotos se quedan esperando en HTTP/2 si se pierde un trozo de la A?',
      opciones: ['Ninguna', 'Solo la A', 'Las tres'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const cuantas = estado.modo === 'hilera' ? fotosParadas(estado.hilera, 'http2').length : 0;
        return cuantas === 0 ? 0 : cuantas === 1 ? 1 : 2;
      },
      explicacion: ([{ estado }]) => {
        const hilera = estado.modo === 'hilera' ? estado.hilera : hileraNueva([]);
        const paradas = (protocolo: Protocolo): string =>
          fotosParadas(hilera, protocolo)
            .join(', ')
            .toUpperCase()
            .replace(/, (?=\w$)/u, ' y ');
        return `Se paran la ${paradas('http2')}. TCP entrega los bytes en orden y no sabe que son de fotos distintas. En HTTP/1.1 y en HTTP/3 espera solo la ${paradas('http3')}.`;
      },
    },
  }),
  escena({
    id: 'dos-por-ciento',
    titulo: 'Dos de cada cien',
    invitacion:
      'La misma página por seis conexiones y por una. En cada paso hay una vuelta. Prueba primero sin perder nada y busca desde qué pérdida ganan las seis.',
    configuracion: { modo: 'carrera', tamano: 'pequenos', perdida: 0.02, semilla: 189 },
  }),
  escena({
    id: 'sin-perdidas',
    titulo: 'Si no se pierde nada',
    invitacion:
      'La ventana de la única se dobla en cada vuelta. Las de las otras se paran en once, que es lo que pesa cada recurso.',
    configuracion: { modo: 'carrera', tamano: 'pequenos', perdida: 0, semilla: 1 },
  }),
  escena({
    id: 'pocos-y-grandes',
    titulo: 'Ocho recursos grandes',
    invitacion: 'Son ocho de 1,4 MB. En cada paso hay diez vueltas.',
    configuracion: { modo: 'carrera', tamano: 'grandes', perdida: 0.002, semilla: 54 },
    prediccion: {
      pregunta: '¿Quién gana con recursos grandes si se pierden dos de cada mil?',
      opciones: ['La única', 'Las seis, por poco', 'Las seis, por mucho'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        if (estado.modo !== 'carrera') return 0;
        const { seis, una } = estado.carrera;
        return una.vueltas <= seis.vueltas ? 0 : una.vueltas < 2 * seis.vueltas ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        estado.modo === 'carrera'
          ? `Las seis acaban en ${enVueltas(estado.carrera.seis.vueltas)}, y la única, en ${enVueltas(estado.carrera.una.vueltas)}. Con un recurso grande cada una llena su ventana, y son seis contra una que se parte por la mitad cada vez que se pierde algo.`
          : '',
    },
  }),
];

export const mesaDeLosFlujos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-intercalar-flujos',
    titulo: 'A quién para el que se pierde',
    resumen: 'Tres fotos por el mismo cable, y una carrera de seis conexiones contra una.',
    representa: [
      'Tres fotos en trozos intercalados, y lo que puede ver el navegador en HTTP/1.1, en HTTP/2 y en HTTP/3 mientras falta uno.',
      'El modelo por vueltas del capítulo, con seis conexiones de HTTP/1.1 y una de HTTP/2.',
    ],
    omite: [
      'Los saludos. Las tres conexiones de HTTP/1.1 ya están abiertas, y en la carrera, las seis.',
      'Que Linux baja la ventana al 70 % cuando pierde algo. Aquí se parte por la mitad, como en el programa, y a la única le hace más daño.',
      'HTTP/3 en la carrera. También tiene una sola ventana, y perder lo frena igual.',
    ],
    fuentes: [
      { recurso: 'thomson-2022-rfc9113-http2', lugar: '§1' },
      { recurso: 'wang-2014-how-speedy-is-spdy', lugar: '§4.2 y figura 3' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeLosFlujos);
