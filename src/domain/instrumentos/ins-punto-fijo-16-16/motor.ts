/** Sumar, multiplicar y dividir números 16.16, movimiento a movimiento y con todos sus bits a la vista. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { CERO, clave, deClave, deTexto, dividir, multiplicar, sumar } from '#dominio/numeros/racional.ts';
import type { Racional } from '#dominio/numeros/racional.ts';
import { ESCALA, FRACCION, cabe, enTantosBits, guardar, leer } from './fijo.ts';
import { examinar, raices, todas } from './piezas.ts';
import { conPunto, entero, enDecimal, enPasos } from './relato.ts';

export type Operacion = 'suma' | 'producto' | 'division';

export interface Configuracion {
  readonly operacion: Operacion;
  /** Los dos números, como los escribe una persona: «1,5». */
  readonly a: string;
  readonly b: string;
  /** Los bits que tiene el sitio en el que se hace la cuenta. */
  readonly ancho: 32 | 64;
}

export type Movimiento = 'opera' | 'corre' | 'recorta';

export interface Estado {
  readonly operacion: Operacion;
  readonly ancho: 32 | 64;
  /** Los números que se han pedido, exactos. */
  readonly pedidos: readonly [string, string];
  /** Los enteros que se guardan. */
  readonly guardados: readonly [number, number];
  readonly dados: readonly Movimiento[];
  /** El entero que hay en medio de la cuenta. Va escrito, porque con 64 bits no cabe en un número. */
  readonly medio: string | null;
  /** Los bits de fracción que lleva el de en medio. */
  readonly coma: number;
  /** Los 16 bits que se han caído por la derecha. */
  readonly caidos: number | null;
  readonly resultado: number | null;
  /** Se ha intentado dividir entre 0. */
  readonly muerto: boolean;
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'suma-un-paso'; readonly cual: 'a' | 'b' };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({
      readonly tipo: 'opera';
      readonly operacion: Operacion;
      readonly izquierda: string;
      readonly derecha: number;
      /** El resultado de la operación con todos sus bits, y lo que ha quedado de él. */
      readonly entero: string;
      readonly queda: string;
      readonly ancho: number;
    } & ConPiezas)
  | ({ readonly tipo: 'divide-entre-cero' } & ConPiezas)
  | ({ readonly tipo: 'sube'; readonly de: number; readonly a: string; readonly queda: string } & ConPiezas)
  | ({ readonly tipo: 'baja'; readonly caidos: number } & ConPiezas)
  | ({ readonly tipo: 'recorta'; readonly habia: string; readonly queda: number } & ConPiezas)
  | ({ readonly tipo: 'otro-numero'; readonly cual: 'a' | 'b'; readonly ahora: number } & ConPiezas)
  | { readonly tipo: 'no-sube' }
  | { readonly tipo: 'ya-esta'; readonly muerto: boolean };

const MOVIMIENTOS: Readonly<Record<Operacion, readonly Movimiento[]>> = {
  suma: ['opera', 'recorta'],
  producto: ['opera', 'corre', 'recorta'],
  division: ['corre', 'opera', 'recorta'],
};

export const elQueToca = ({ operacion, dados, muerto }: Estado): Movimiento | null =>
  muerto ? null : (MOVIMIENTOS[operacion][dados.length] ?? null);

const leido = (texto: string): Racional => {
  const valor = deTexto(texto);
  return valor !== null && cabe(valor) ? valor : CERO;
};

function preparar(
  { operacion, ancho }: Pick<Configuracion, 'operacion' | 'ancho'>,
  [a, b]: readonly [Racional, Racional],
): Estado {
  return {
    operacion,
    ancho: ancho === 32 ? 32 : 64,
    pedidos: [clave(a), clave(b)],
    guardados: [Number(guardar(a)), Number(guardar(b))],
    dados: [],
    medio: null,
    coma: FRACCION,
    caidos: null,
    resultado: null,
    muerto: false,
  };
}

/** Lo que daría la operación sin guardar nada en 16.16, o `null` si es dividir entre cero. */
export function exactoDe({ operacion, pedidos }: Pick<Estado, 'operacion' | 'pedidos'>): Racional | null {
  const [a, b] = [deClave(pedidos[0]), deClave(pedidos[1])];
  if (operacion === 'suma') return sumar(a, b);
  if (operacion === 'producto') return multiplicar(a, b);
  return b.n === 0n ? null : dividir(a, b);
}

type SinPiezas<S> = S extends ConPiezas ? Omit<S, 'piezas'> : never;

interface Paso {
  readonly estado: Estado;
  readonly suceso: SinPiezas<Suceso>;
}

function operar(estado: Estado): Paso {
  const { operacion, guardados, medio, ancho } = estado;
  const [a, b] = [BigInt(guardados[0]), BigInt(guardados[1])];
  const izquierda = operacion === 'division' ? BigInt(medio ?? 0) : a;
  if (operacion === 'division' && b === 0n) {
    return { estado: { ...estado, muerto: true }, suceso: { tipo: 'divide-entre-cero' } };
  }
  const todo = { suma: () => a + b, producto: () => a * b, division: () => izquierda / b }[operacion]();
  const queda = String(enTantosBits(ancho, todo));
  return {
    estado: { ...estado, medio: queda, coma: operacion === 'producto' ? 2 * FRACCION : FRACCION },
    suceso: {
      tipo: 'opera',
      operacion,
      izquierda: String(izquierda),
      derecha: guardados[1],
      entero: String(todo),
      queda,
      ancho,
    },
  };
}

function correr(estado: Estado): Paso {
  const { operacion, guardados, medio, ancho } = estado;
  if (operacion === 'division') {
    const subido = BigInt(guardados[0]) * ESCALA;
    const queda = String(enTantosBits(ancho, subido));
    return {
      estado: { ...estado, medio: queda, coma: 2 * FRACCION },
      suceso: { tipo: 'sube', de: guardados[0], a: String(subido), queda },
    };
  }
  const antes = BigInt(medio ?? 0);
  const caidos = Number(antes & (ESCALA - 1n));
  return {
    estado: { ...estado, medio: String(antes >> BigInt(FRACCION)), coma: FRACCION, caidos },
    suceso: { tipo: 'baja', caidos },
  };
}

function recortar(estado: Estado): Paso {
  const habia = estado.medio ?? '0';
  const resultado = Number(enTantosBits(32, BigInt(habia)));
  return { estado: { ...estado, resultado }, suceso: { tipo: 'recorta', habia, queda: resultado } };
}

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function seguir(antes: Estado): Transicion<Estado, Suceso> {
  const toca = elQueToca(antes);
  if (toca === null) return { estado: antes, sucesos: [{ tipo: 'ya-esta', muerto: antes.muerto }] };
  const { estado, suceso } = { opera: operar, corre: correr, recorta: recortar }[toca](antes);
  const ahora: Estado = { ...estado, dados: [...antes.dados, toca] };
  return { estado: ahora, sucesos: [{ ...suceso, piezas: cambiadas(antes, ahora) }] };
}

/** Le suma al número el paso más pequeño que hay, y se empieza otra vez. */
function sumarUnPaso(antes: Estado, cual: 'a' | 'b'): Transicion<Estado, Suceso> {
  const [a, b] = antes.guardados;
  const ahora = (cual === 'a' ? a : b) + 1;
  const nuevo = leer(BigInt(ahora));
  if (!cabe(nuevo)) return { estado: antes, sucesos: [{ tipo: 'no-sube' }] };
  const [suyoA, suyoB] = [deClave(antes.pedidos[0]), deClave(antes.pedidos[1])];
  const estado = preparar(antes, cual === 'a' ? [nuevo, suyoB] : [suyoA, nuevo]);
  return {
    estado,
    sucesos: [{ tipo: 'otro-numero', cual, ahora, piezas: cambiadas(antes, estado) }],
  };
}

const SIGNOS: Readonly<Record<Operacion, string>> = { suma: '+', producto: '×', division: '÷' };

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'opera': {
      const { operacion, izquierda, derecha, entero: todo, queda, ancho } = suceso;
      const cuenta = `${entero(izquierda)} ${SIGNOS[operacion]} ${entero(derecha)} son ${entero(todo)}`;
      const donde = {
        suma: 'La coma no se mueve.',
        producto: 'Cada factor lleva 16 bits de fracción, y el producto, 32.',
        division: 'Lo que sobra se tira, y la coma queda en su sitio.',
      }[operacion];
      return todo === queda
        ? `${cuenta}. ${donde}`
        : `${cuenta}, y en ${ancho} bits no cabe. Queda ${entero(queda)}.`;
    }
    case 'divide-entre-cero':
      return 'El divisor se ha guardado como 0. El procesador no puede dividir y el programa muere.';
    case 'sube': {
      const { de, a, queda } = suceso;
      const hecho = `Los bits de ${entero(de)} se corren 16 lugares a la izquierda`;
      return a === queda
        ? `${hecho}, para que al dividir queden 16 de fracción.`
        : `${hecho}, y los de arriba se caen. Queda ${entero(queda)}.`;
    }
    case 'baja':
      return suceso.caidos === 0
        ? 'Se corre 16 lugares a la derecha y la coma vuelve a su sitio. Los que se caen eran ceros.'
        : `Se corre 16 lugares a la derecha y la coma vuelve a su sitio. Se pierden ${enPasos(suceso.caidos)}.`;
    case 'recorta': {
      const { habia, queda } = suceso;
      const sale = conPunto(`Sale ${enDecimal(leer(BigInt(queda)))}`);
      return habia === String(queda)
        ? `Cabe en 32 bits y se guarda tal cual. ${sale}`
        : `En 32 bits no cabe, y se quedan los de abajo. ${sale}`;
    }
    case 'otro-numero':
      return `Se le suma un paso a \`${suceso.cual}\`, que ahora guarda ${entero(suceso.ahora)}. La cuenta empieza otra vez.`;
    case 'no-sube':
      return 'Ese ya es el mayor número que cabe.';
    case 'ya-esta':
      return suceso.muerto ? 'El programa ha muerto en la división.' : 'La cuenta ya está hecha.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-punto-fijo-16-16',
  iniciar: (configuracion) => preparar(configuracion, [leido(configuracion.a), leido(configuracion.b)]),
  reducir: (estado, accion) => (accion.tipo === 'sigue' ? seguir(estado) : sumarUnPaso(estado, accion.cual)),
  siguiente: (estado) => (elQueToca(estado) === null ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'suma-un-paso') return `Súmale un paso a \`${accion.cual}\``;
    switch (elQueToca(estado)) {
      case 'opera':
        return {
          suma: 'Suma los enteros',
          producto: 'Multiplica los enteros',
          division: 'Divide los enteros',
        }[estado.operacion];
      case 'corre':
        return estado.operacion === 'division'
          ? 'Corre los bits a la izquierda'
          : 'Corre los bits a la derecha';
      case 'recorta':
        return 'Guarda el resultado en 32 bits';
      case null:
        return 'No queda nada que hacer';
    }
  },
  narrar: (suceso) =>
    'piezas' in suceso ? { texto: contar(suceso), piezas: suceso.piezas } : { texto: contar(suceso) },
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'con 64 bits en medio, el producto de los dos enteros está entero',
      seCumple: ({ operacion, dados, medio, guardados }) =>
        operacion !== 'producto' ||
        dados.length !== 1 ||
        medio === String(BigInt(guardados[0]) * BigInt(guardados[1])),
      exigible: ({ ancho }) => ancho === 64,
    },
    {
      nombre: 'lo que se cae al volver a poner la coma no llega a un paso',
      seCumple: ({ caidos }) => caidos === null || (caidos >= 0 && caidos < Number(ESCALA)),
    },
  ],
};
