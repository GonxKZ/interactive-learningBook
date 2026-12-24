/** Cada número con sus bits de cuatro en cuatro, lo que se cae por la derecha, y lo que tendría que haber dado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { absoluto, deClave, escribir, multiplicar, racional, restar } from '#dominio/numeros/racional.ts';
import { CIFRAS, ESCALA, FRACCION, cifraEn, enBits, leer } from './fijo.ts';
import { exactoDe } from './motor.ts';
import type { Estado } from './motor.ts';
import { enDecimal, enPasos, entero } from './relato.ts';

const SUELTA = { padre: null, partes: [], relaciones: [] } as const;

export const raices = ({ operacion }: Pick<Estado, 'operacion'>): readonly IdPieza[] => [
  'a',
  'b',
  'medio',
  ...(operacion === 'producto' ? ['caidos'] : []),
  'resultado',
  'exacto',
  'error',
];

/** Una cifra del número de en medio, con el lugar en el que está ahora. */
export interface Cifra {
  /** El lugar en el que nació. La sigue cuando los bits se corren. */
  readonly cual: number;
  /** Desde la derecha. Con un número negativo, se ha caído. */
  readonly lugar: number;
  readonly bits: number;
}

const CORRIDAS = FRACCION / 4;

export const cifrasEnMedio = ({ ancho }: Pick<Estado, 'ancho'>): number => ancho / 4;

/** Las del número de en medio, de izquierda a derecha, y después las que se han caído. */
export function cifrasDelMedio(estado: Estado): readonly Cifra[] {
  const { medio, caidos } = estado;
  if (medio === null) return [];
  const numero = BigInt(medio);
  const corridas = caidos === null ? 0 : CORRIDAS;
  const cuantas = cifrasEnMedio(estado);
  return Array.from({ length: cuantas + corridas }, (_, desde) => {
    const cual = cuantas + corridas - 1 - desde;
    const lugar = cual - corridas;
    return { cual, lugar, bits: lugar < 0 ? cifraEn(BigInt(caidos ?? 0), cual) : cifraEn(numero, lugar) };
  });
}

const peso = (exponente: number): string =>
  exponente >= 0 ? entero(2n ** BigInt(exponente)) : `1/${entero(2n ** BigInt(-exponente))}`;

/** Lo que valen los cuatro bits de un lugar, del mayor al menor. */
function pesos(lugar: number, coma: number, lugares: number): string {
  const mayor = 4 * lugar + 3 - coma;
  const primero = `${lugar === lugares - 1 ? '−' : ''}${peso(mayor)}`;
  return `${primero}, ${peso(mayor - 1)}, ${peso(mayor - 2)} y ${peso(mayor - 3)}`;
}

function unaCifra(
  de: { readonly id: IdPieza; readonly padre: IdPieza; readonly numero: string },
  { lugar, bits }: Pick<Cifra, 'lugar' | 'bits'>,
  { coma, lugares }: { readonly coma: number; readonly lugares: number },
): PiezaViva {
  return {
    ...SUELTA,
    ...de,
    nombre: `Bits ${4 * lugar + 3} a ${4 * lugar} de ${de.numero}`,
    valor: `\`${enBits(bits)}\``,
    explicacion: `${4 * lugar >= coma ? 'Son de la parte entera.' : 'Son de la fracción.'} Valen ${pesos(lugar, coma, lugares)}${
      lugar === lugares - 1 ? '. El primero es el del signo' : ''
    }.`,
  };
}

const partesDe = (id: IdPieza): readonly IdPieza[] =>
  Array.from({ length: CIFRAS }, (_, desde) => `${id}/cifra-${CIFRAS - 1 - desde}`);

function elNumero({ guardados, pedidos }: Estado, id: 'a' | 'b'): PiezaViva {
  const cual = id === 'a' ? 0 : 1;
  const [guardado, pedido] = [guardados[cual], deClave(pedidos[cual])];
  const exacto = restar(leer(BigInt(guardado)), pedido).n === 0n;
  return {
    ...SUELTA,
    id,
    nombre: `El número \`${id}\``,
    valor: `${enDecimal(leer(BigInt(guardado)))}, guardado como ${entero(guardado)}`,
    explicacion: exacto
      ? 'Cae justo en un paso de 1/65\u202F536 y se guarda sin perder nada.'
      : `Se pedía ${enDecimal(pedido)}, que cae entre dos pasos. Se guarda el que queda más cerca del 0.`,
    partes: partesDe(id),
    relaciones: [
      { tipo: 'alimenta', hacia: 'medio', explicacion: 'La cuenta se hace con el entero que guarda.' },
    ],
  };
}

function elDeEnMedio(estado: Estado): PiezaViva {
  const { medio, coma, ancho, muerto } = estado;
  return {
    ...SUELTA,
    id: 'medio',
    nombre: 'Lo que hay en medio',
    valor: medio === null ? 'vacío' : entero(medio),
    explicacion: muerto
      ? 'Es lo que se iba a dividir entre 0.'
      : medio === null
        ? `Aquí caben ${ancho} bits.`
        : `Tiene ${ancho} bits, y ${coma} son de fracción.`,
    partes: cifrasDelMedio(estado)
      .filter(({ lugar }) => lugar >= 0)
      .map(({ cual }) => `medio/${cual}`),
    relaciones: [
      { tipo: 'precede', hacia: 'resultado', explicacion: 'De aquí se guardan los 32 bits de abajo.' },
    ],
  };
}

const LOS_CAIDOS: readonly IdPieza[] = Array.from(
  { length: CORRIDAS },
  (_, desde) => `medio/${CORRIDAS - 1 - desde}`,
);

function delMedio(estado: Estado, cual: number): PiezaViva | null {
  const cifra = cifrasDelMedio(estado).find((una) => una.cual === cual);
  if (cifra === undefined) return null;
  const id = `medio/${cual}`;
  if (cifra.lugar < 0) {
    return {
      ...SUELTA,
      id,
      padre: 'caidos',
      nombre: `Bits caídos, cifra ${cual}`,
      valor: `\`${enBits(cifra.bits)}\``,
      explicacion: 'Estaban por debajo del último paso que se puede guardar.',
    };
  }
  const { coma } = estado;
  // El nombre es el del sitio en el que nació, que es lo que no cambia al correrse.
  return {
    ...unaCifra({ id, padre: 'medio', numero: 'en medio' }, cifra, { coma, lugares: cifrasEnMedio(estado) }),
    nombre: `Cifra ${cual} del de en medio`,
  };
}

function elResultado({ resultado, muerto }: Estado): PiezaViva {
  return {
    ...SUELTA,
    id: 'resultado',
    nombre: 'El resultado',
    valor:
      resultado === null
        ? muerto
          ? 'no hay'
          : 'sin calcular'
        : `${enDecimal(leer(BigInt(resultado)))}, guardado como ${entero(resultado)}`,
    explicacion: muerto
      ? 'El programa se ha parado antes de tener uno.'
      : 'Es otro número 16.16, y con él se puede seguir operando.',
    partes: resultado === null ? [] : partesDe('resultado'),
  };
}

function elExacto(estado: Estado): PiezaViva {
  const exacto = exactoDe(estado);
  return {
    ...SUELTA,
    id: 'exacto',
    nombre: 'Lo que tenía que dar',
    valor: exacto === null ? 'no existe' : enDecimal(exacto),
    explicacion:
      exacto === null
        ? 'Entre 0 no se puede dividir.'
        : 'Es la cuenta con los números que se han pedido, hecha con fracciones y sin guardar nada por el camino.',
  };
}

function elError(estado: Estado): PiezaViva {
  const { resultado } = estado;
  const exacto = exactoDe(estado);
  const base = { ...SUELTA, id: 'error', nombre: 'Lo que falta o sobra' };
  if (resultado === null || exacto === null) {
    return { ...base, valor: 'sin calcular', explicacion: 'Se sabe cuando hay un resultado.' };
  }
  const diferencia = multiplicar(restar(leer(BigInt(resultado)), exacto), racional(ESCALA));
  return {
    ...base,
    valor:
      diferencia.n === 0n
        ? 'nada'
        : `${diferencia.n < 0n ? 'faltan' : 'sobran'} ${escribir(absoluto(diferencia), 4)} pasos`,
    explicacion:
      diferencia.n === 0n
        ? 'Es exacto.'
        : 'Un paso es 1/65\u202F536. Se junta lo que se perdió al guardar los dos números y lo que se pierde en la cuenta.',
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const suelta = /^(a|b|resultado)\/cifra-([0-7])$/u.exec(id);
  if (suelta !== null) {
    const [, padre = '', lugar = '0'] = suelta;
    const numero =
      { a: estado.guardados[0], b: estado.guardados[1], resultado: estado.resultado }[padre] ?? null;
    if (numero === null) return null;
    return unaCifra(
      { id, padre, numero: padre === 'resultado' ? 'el resultado' : `\`${padre}\`` },
      { lugar: Number(lugar), bits: cifraEn(BigInt(numero), Number(lugar)) },
      { coma: FRACCION, lugares: CIFRAS },
    );
  }
  const medio = /^medio\/(0|1?[1-9]|10)$/u.exec(id)?.[1];
  if (medio !== undefined) return delMedio(estado, Number(medio));
  switch (id) {
    case 'a':
    case 'b':
      return elNumero(estado, id);
    case 'medio':
      return elDeEnMedio(estado);
    case 'caidos':
      if (estado.operacion !== 'producto') return null;
      return {
        ...SUELTA,
        id,
        nombre: 'Lo que se cae',
        valor:
          estado.caidos === null ? 'nada todavía' : estado.caidos === 0 ? 'ceros' : enPasos(estado.caidos),
        explicacion: 'Son los 16 bits de abajo del producto. Al correrlo a la derecha se quedan fuera.',
        partes: estado.caidos === null ? [] : LOS_CAIDOS,
      };
    case 'resultado':
      return elResultado(estado);
    case 'exacto':
      return elExacto(estado);
    case 'error':
      return elError(estado);
    default:
      return null;
  }
}

export const todas = (estado: Estado): readonly IdPieza[] =>
  raices(estado).flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
