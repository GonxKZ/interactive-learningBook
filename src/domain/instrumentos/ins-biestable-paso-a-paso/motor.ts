/**
 * Cuatro circuitos de NAND cuya salida vuelve a su entrada, vistos paso a paso: el anillo, el biestable SR,
 * el latch D y el biestable por flanco. Un paso es lo que tarda una puerta en contestar.
 */
import {
  anillo,
  asentar,
  biestable,
  estaQuieto,
  latch,
  pasoDeNand,
  sr,
} from '#dominio/circuitos/con-memoria.ts';
import type { Bit, Bits, Nand } from '#dominio/circuitos/con-memoria.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';

export type IdCircuito = 'anillo' | 'sr' | 'latch' | 'flanco';

/** Alguien cambia una entrada en un momento dado, contado en pasos desde el principio. */
export interface Toque {
  readonly en: number;
  readonly entrada: string;
  readonly valor: Bit;
}

export interface Configuracion {
  readonly circuito: IdCircuito;
  /** Cuántos inversores tiene el anillo. Los demás circuitos no lo usan. */
  readonly inversores?: number;
  /** El bit que guarda al empezar. En el anillo, lo que vale el primer inversor. */
  readonly guarda: Bit;
  /** Entradas que no empiezan sueltas. */
  readonly entradas: Bits;
  readonly guion: readonly Toque[];
}

export interface Estado {
  readonly circuito: IdCircuito;
  readonly inversores: number;
  readonly bits: Bits;
  /** Lo que valía cada punto en los pasos que ya han pasado, uno por paso y con los mandos como quedaron. */
  readonly historia: readonly Bits[];
  readonly paso: number;
  /** Lo que queda por tocar, en orden. */
  readonly guion: readonly Toque[];
  /** Falso mientras alguna puerta tenga que cambiar. */
  readonly quieto: boolean;
}

export type Accion =
  { readonly tipo: 'paso' } | { readonly tipo: 'toque'; readonly entrada: string; readonly valor: Bit };

interface Cambio {
  readonly punto: string;
  readonly valor: Bit;
}

export type Suceso =
  | {
      readonly tipo: 'paso';
      readonly cambian: readonly Cambio[];
      readonly quieto: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'toque';
      readonly entrada: string;
      readonly valor: Bit;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'nada-que-hacer' }
  | { readonly tipo: 'no-existe' }
  | { readonly tipo: 'ya-estaba'; readonly entrada: string; readonly valor: Bit };

const DATO_Y_MANDO: Readonly<Record<IdCircuito, readonly string[]>> = {
  anillo: [],
  sr: ['s', 'r'],
  latch: ['d', 'permiso'],
  flanco: ['d', 'reloj'],
};

export const redDe = ({ circuito, inversores }: Pick<Estado, 'circuito' | 'inversores'>): readonly Nand[] => {
  switch (circuito) {
    case 'anillo':
      return anillo(inversores);
    case 'sr':
      return sr('', 's', 'r');
    case 'latch':
      return latch('', 'd', 'permiso');
    case 'flanco':
      return biestable('', 'd', 'reloj');
  }
};

const contrario = (bit: Bit): Bit => (bit === 1 ? 0 : 1);

/** Los puntos en los que vive el bit guardado, de la salida hacia dentro. */
const SALIDAS: Readonly<Record<IdCircuito, string>> = {
  anillo: 'c1',
  sr: 'q',
  latch: 'q',
  flanco: 'segundo/q',
};

/** El bit que recuerda el circuito, o `null` si sus dos salidas no se contradicen o no paran quietas. */
export function queGuarda({ circuito, bits, quieto }: Estado): Bit | null {
  const salida = SALIDAS[circuito];
  const q = bits[salida];
  if (!quieto || q === undefined || bits[`${salida}-barra`] === q) return null;
  return q;
}

const PASOS_PARA_EMPEZAR = 50;

function bitsAlEmpezar({ circuito, guarda, entradas }: Configuracion, red: readonly Nand[]): Bits {
  if (circuito === 'anillo')
    return Object.fromEntries(red.map(({ salida }, i) => [salida, i % 2 === 0 ? guarda : contrario(guarda)]));
  const conMemoria = Object.fromEntries(
    red.map(({ salida }): [string, Bit] => {
      if (salida.endsWith('q')) return [salida, guarda];
      return [salida, salida.endsWith('q-barra') ? contrario(guarda) : 1];
    }),
  );
  const suelto: Bits = { ...conMemoria, s: 1, r: 1, d: guarda, permiso: 0, reloj: 0 };
  const suyas = DATO_Y_MANDO[circuito];
  const dejarQuieto = (bits: Bits): Bits => asentar(red, bits, PASOS_PARA_EMPEZAR) ?? bits;
  const puestas = Object.fromEntries(Object.entries(entradas).filter(([nombre]) => suyas.includes(nombre)));
  const bits = dejarQuieto({ ...dejarQuieto(suelto), ...puestas });
  const puntos = [...suyas, ...red.map(({ salida }) => salida)];
  return Object.fromEntries(puntos.map((punto) => [punto, bits[punto] ?? 1]));
}

const NOMBRES: Readonly<Record<string, string>> = {
  s: 'S̄',
  r: 'R̄',
  d: 'D',
  permiso: 'el permiso',
  reloj: 'el reloj',
  'sin-reloj': 'el reloj invertido',
  pone: 'la puerta de poner',
  quita: 'la puerta de quitar',
  q: 'Q',
  'q-barra': 'Q̄',
};

const LATCHES: Readonly<Record<string, string>> = { primero: 'primer latch', segundo: 'segundo latch' };

const nombreDe = (punto: string): string => {
  const [caja = '', dentro] = punto.split('/');
  const nombre = NOMBRES[dentro ?? caja] ?? `el inversor ${punto.slice(1)}`;
  return dentro === undefined ? nombre : `${nombre} del ${LATCHES[caja] ?? caja}`;
};

/** «de» delante de un nombre, que con «el» se junta en «del». */
const deQuien = (nombre: string): string => (nombre.startsWith('el ') ? `d${nombre}` : `de ${nombre}`);

const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const enLista = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;

const QUE_HACE: Readonly<Record<string, string>> = {
  s: 'Es el mando de poner. Actúa cuando vale 0; a 1 está suelto.',
  r: 'Es el mando de quitar. Actúa cuando vale 0; a 1 está suelto.',
  d: 'Es el dato que se quiere guardar.',
  permiso: 'A 1 deja que el dato mande sobre el circuito; a 0 lo deja fuera.',
  reloj: 'Lo que guarda el biestable solo cambia cuando el reloj pasa de 0 a 1.',
  'sin-reloj': 'Da el permiso al primer latch, y por eso lo abre justo cuando el segundo se cierra.',
  pone: 'Baja a 0 cuando hay permiso y el dato es 1. Es el mando de poner de las dos puertas cruzadas.',
  quita: 'Baja a 0 cuando hay permiso y el dato es 0. Es el mando de quitar de las dos puertas cruzadas.',
  q: 'Es la salida que se lee. Vuelve a la puerta de enfrente, y por eso se sostiene sola.',
  'q-barra': 'Con los mandos sueltos es la contraria de Q, y la que la mantiene como está.',
};

const cajasDe = (circuito: IdCircuito): readonly string[] =>
  circuito === 'flanco' ? ['primero', 'segundo'] : [];

const estaAbierto = (bits: Bits, caja: string): boolean =>
  bits[caja === 'primero' ? 'sin-reloj' : 'reloj'] === 1;

/** Cómo está un latch: si deja pasar el dato, y qué bit tiene. Con las dos salidas iguales no tiene ninguno. */
function comoEsta(bits: Bits, caja: string): Pick<PiezaViva, 'valor' | 'explicacion'> {
  const q = bits[`${caja}/q`] ?? 0;
  if (estaAbierto(bits, caja))
    return {
      valor: `abierto, deja pasar un ${q}`,
      explicacion: 'Tiene permiso, así que su salida sigue al dato que le llega.',
    };
  if (bits[`${caja}/q-barra`] === q)
    return {
      valor: 'cerrado, a medias',
      explicacion: 'Se cerró con el dato a medio llegar, y sus dos puertas cruzadas no paran de cambiar.',
    };
  return {
    valor: `cerrado, con un ${q}`,
    explicacion: 'No tiene permiso, así que se queda con lo último que vio.',
  };
}

function examinarCaja({ circuito, inversores, bits }: Estado, id: string): PiezaViva {
  const partes = redDe({ circuito, inversores })
    .map(({ salida }) => salida)
    .filter((salida) => salida.startsWith(`${id}/`));
  return {
    id,
    padre: null,
    nombre: mayuscula(LATCHES[id] ?? id),
    ...comoEsta(bits, id),
    termino: 'latch',
    partes,
    relaciones:
      id === 'primero'
        ? [{ tipo: 'alimenta', hacia: 'segundo', explicacion: 'Su salida es el dato del segundo latch.' }]
        : [],
  };
}

/** Un cable: el punto que vale tanto, y las puertas que lo miran. */
function examinarPunto(estado: Estado, id: string, red: readonly Nand[]): PiezaViva | null {
  const valor = estado.bits[id];
  if (valor === undefined) return null;
  const puerta = red.find(({ salida }) => salida === id);
  const [caja = '', dentro] = id.split('/');
  const miran = red.filter(({ entradas }) => entradas.includes(id));
  const entradas = [...new Set(puerta?.entradas ?? [])].map(
    (punto) => `${nombreDe(punto)} vale ${estado.bits[punto] ?? 1}`,
  );
  const deDonde =
    puerta === undefined
      ? ''
      : ` Es una puerta NAND${entradas.length === 1 ? ' con las dos entradas unidas' : ''}: ${enLista(entradas)}.`;
  return {
    id,
    padre: dentro === undefined ? null : caja,
    nombre: mayuscula(nombreDe(id)),
    valor: String(valor),
    explicacion: `${QUE_HACE[dentro ?? caja] ?? 'Da siempre lo contrario de lo que le llega.'}${deDonde}`,
    partes: [],
    relaciones: miran.map(({ salida }): RelacionViva => ({
      tipo: 'alimenta',
      hacia: salida,
      explicacion: `Es una de las entradas ${deQuien(nombreDe(salida))}.`,
    })),
  };
}

function piezasDe(estado: Estado): readonly IdPieza[] {
  const dentro = redDe(estado).map(({ salida }) => salida);
  return [
    ...DATO_Y_MANDO[estado.circuito],
    ...dentro.filter((salida) => !salida.includes('/')),
    ...cajasDe(estado.circuito),
  ];
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  return cajasDe(estado.circuito).includes(id)
    ? examinarCaja(estado, id)
    : examinarPunto(estado, id, redDe(estado));
}

function piezasCambiadas(antes: Estado, ahora: Estado): readonly IdPieza[] {
  const todas = [...cajasDe(antes.circuito), ...Object.keys(antes.bits)];
  return todas.filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));
}

function darPaso(estado: Estado): Transicion<Estado, Suceso> {
  if (estado.quieto && estado.guion.length === 0) return { estado, sucesos: [{ tipo: 'nada-que-hacer' }] };
  const red = redDe(estado);
  const bits = pasoDeNand(red, estado.bits);
  const siguiente: Estado = {
    ...estado,
    bits,
    historia: [...estado.historia, estado.bits],
    paso: estado.paso + 1,
    quieto: estaQuieto(red, bits),
  };
  const cambian = red.flatMap(({ salida }): Cambio[] => {
    const valor = bits[salida];
    return valor === undefined || valor === estado.bits[salida] ? [] : [{ punto: salida, valor }];
  });
  const piezas = piezasCambiadas(estado, siguiente);
  return { estado: siguiente, sucesos: [{ tipo: 'paso', cambian, quieto: siguiente.quieto, piezas }] };
}

/** El toque que toca ahora, si el guion tiene alguno pendiente para este paso. */
const pendiente = ({ guion: [primero], paso }: Estado): Toque | null =>
  primero !== undefined && primero.en <= paso ? primero : null;

function tocar(estado: Estado, entrada: string, valor: Bit): Transicion<Estado, Suceso> {
  if (!DATO_Y_MANDO[estado.circuito].includes(entrada)) return { estado, sucesos: [{ tipo: 'no-existe' }] };
  const delGuion = pendiente(estado);
  const guion =
    delGuion?.entrada === entrada && delGuion.valor === valor ? estado.guion.slice(1) : estado.guion;
  const bits: Bits = { ...estado.bits, [entrada]: valor };
  if (estado.bits[entrada] === valor)
    return {
      estado: guion === estado.guion ? estado : { ...estado, guion },
      sucesos: [{ tipo: 'ya-estaba', entrada, valor }],
    };
  const siguiente: Estado = { ...estado, bits, guion, quieto: estaQuieto(redDe(estado), bits) };
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'toque', entrada, valor, piezas: piezasCambiadas(estado, siguiente) }],
  };
}

const sonContrarias = ({ circuito, bits }: Estado): boolean => {
  if (circuito === 'anillo') return true;
  const salida = SALIDAS[circuito];
  return bits[salida] !== bits[`${salida}-barra`];
};

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-biestable-paso-a-paso',
  iniciar: (configuracion) => {
    const { circuito, inversores = 2, guion } = configuracion;
    const red = redDe({ circuito, inversores });
    const bits = bitsAlEmpezar(configuracion, red);
    return { circuito, inversores, bits, historia: [], paso: 0, guion, quieto: estaQuieto(red, bits) };
  },
  reducir: (estado, accion) =>
    accion.tipo === 'paso' ? darPaso(estado) : tocar(estado, accion.entrada, accion.valor),
  siguiente: (estado) => {
    const toca = pendiente(estado);
    if (toca !== null) return { tipo: 'toque', entrada: toca.entrada, valor: toca.valor };
    return estado.quieto && estado.guion.length === 0 ? null : { tipo: 'paso' };
  },
  describir: (accion) =>
    accion.tipo === 'paso'
      ? 'Pasa el tiempo de una puerta'
      : `${mayuscula(nombreDe(accion.entrada))} se pone a ${accion.valor}`,
  reloj: {
    momento: ({ paso }) => paso,
    describir: (momento) => `paso ${momento}`,
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'paso': {
        const { cambian, quieto, piezas } = suceso;
        const [unico, otro] = cambian;
        const cuales = enLista(cambian.map(({ punto, valor }) => `${nombreDe(punto)} a ${valor}`));
        let texto = `Cambian ${cuales}.`;
        if (unico === undefined) texto = 'Pasa el tiempo y no cambia nada.';
        else if (otro === undefined) texto = `${mayuscula(nombreDe(unico.punto))} cambia a ${unico.valor}.`;
        return {
          texto: quieto && unico !== undefined ? `${texto} El circuito se ha quedado quieto.` : texto,
          piezas,
        };
      }
      case 'toque':
        return {
          texto: `${mayuscula(nombreDe(suceso.entrada))} se pone a ${suceso.valor}.`,
          piezas: suceso.piezas,
        };
      case 'nada-que-hacer':
        return { texto: 'El circuito está quieto: sin tocar ninguna entrada no va a cambiar nada.' };
      case 'no-existe':
        return { texto: 'Este circuito no tiene ninguna entrada que se llame así.' };
      case 'ya-estaba':
        return { texto: `${mayuscula(nombreDe(suceso.entrada))} ya estaba a ${suceso.valor}.` };
    }
  },
  piezas: piezasDe,
  examinar,
  invariantes: [
    {
      nombre: 'en un circuito quieto cada puerta vale lo que mandan sus entradas',
      seCumple: (estado) => estado.quieto === estaQuieto(redDe(estado), estado.bits),
    },
    {
      nombre: 'con los mandos sueltos y el circuito quieto, una salida es la contraria de la otra',
      seCumple: (estado) =>
        !estado.quieto || (estado.bits['s'] === 0 && estado.bits['r'] === 0) || sonContrarias(estado),
    },
    {
      nombre: 'un anillo con un número impar de inversores no se queda nunca quieto',
      seCumple: ({ circuito, inversores, quieto }) =>
        circuito !== 'anillo' || inversores % 2 === 0 || !quieto,
    },
    {
      nombre: 'la historia tiene un renglón por cada paso que ha pasado',
      seCumple: ({ historia, paso }) => historia.length === paso,
    },
  ],
};
