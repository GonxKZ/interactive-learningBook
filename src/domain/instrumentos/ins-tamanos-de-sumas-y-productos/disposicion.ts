/** Dónde cae cada parte y cuánto mide todo, con las reglas de la biblioteca de GCC en x86-64. */
import type { Configuracion, Estado, Tipo, Trozo } from './estado.ts';

export const MIDE: Readonly<Record<Tipo, { readonly bytes: number; readonly alineacion: number }>> = {
  bool: { bytes: 1, alineacion: 1 },
  char: { bytes: 1, alineacion: 1 },
  short: { bytes: 2, alineacion: 2 },
  int: { bytes: 4, alineacion: 4 },
  double: { bytes: 8, alineacion: 8 },
  string: { bytes: 32, alineacion: 8 },
};

/** El primer múltiplo de `de` que no es menor. */
const multiplo = (numero: number, de: number): number => Math.ceil(numero / de) * de;

type SinEscala = Pick<Configuracion, 'forma' | 'partes'>;

/** En un `optional` solo hay una. */
export const partesDe = ({ forma, partes }: SinEscala): readonly Tipo[] =>
  forma === 'optional' ? partes.slice(0, 1) : partes;

export const alineacionDe = (configuracion: SinEscala): number =>
  Math.max(...partesDe(configuracion).map((tipo) => MIDE[tipo].alineacion));

/** Una detrás de otra, cada una en un múltiplo de su alineación. La tupla empieza por la última. */
function enFila(configuracion: SinEscala): readonly Trozo[] {
  const partes = partesDe(configuracion).map((tipo, cual) => ({ tipo, cual }));
  const orden = configuracion.forma === 'tuple' ? partes.toReversed() : partes;
  const puestas: Trozo[] = [];
  for (const { tipo, cual } of orden) {
    const anterior = puestas.at(-1);
    const libre = anterior === undefined ? 0 : anterior.desde + anterior.mide;
    const desde = multiplo(libre, MIDE[tipo].alineacion);
    puestas.push({ clase: 'parte', cual, tipo, desde, mide: MIDE[tipo].bytes, salta: desde - libre });
  }
  return puestas;
}

/** Todas en el mismo sitio, y detrás un byte que dice cuál hay. */
function unaEncimaDeOtra(configuracion: SinEscala): readonly Trozo[] {
  const partes = partesDe(configuracion);
  const sitio = multiplo(Math.max(...partes.map((tipo) => MIDE[tipo].bytes)), alineacionDe(configuracion));
  return [
    ...partes.map((tipo, cual): Trozo => ({
      clase: 'parte',
      cual,
      tipo,
      desde: 0,
      mide: MIDE[tipo].bytes,
      salta: 0,
    })),
    { clase: configuracion.forma === 'optional' ? 'bandera' : 'indice', desde: sitio, mide: 1 },
  ];
}

/** Lo que se pone, en orden. Lo último es lo que falta hasta un múltiplo de la alineación, que puede ser nada. */
export function disposicionDe(configuracion: SinEscala): readonly Trozo[] {
  const { forma } = configuracion;
  const puestos =
    forma === 'struct' || forma === 'tuple' ? enFila(configuracion) : unaEncimaDeOtra(configuracion);
  const ocupado = Math.max(...puestos.map(({ desde, mide }) => desde + mide));
  const alineacion = alineacionDe(configuracion);
  return [
    ...puestos,
    { clase: 'final', desde: ocupado, mide: multiplo(ocupado, alineacion) - ocupado, alineacion },
  ];
}

export function tamanoDe(configuracion: SinEscala): number {
  const final = disposicionDe(configuracion).at(-1);
  return final === undefined ? 0 : final.desde + final.mide;
}

/** Los bytes que no guardan nada, contando los de en medio y los del final. */
export const rellenoDe = (configuracion: SinEscala): number =>
  disposicionDe(configuracion).reduce(
    (suma, trozo) =>
      suma + (trozo.clase === 'parte' ? trozo.salta : trozo.clase === 'final' ? trozo.mide : 0),
    0,
  );

export const yaPuestos = (estado: Estado): readonly Trozo[] => disposicionDe(estado).slice(0, estado.puestos);

export const escribir = ({ forma, partes }: SinEscala): string =>
  forma === 'struct'
    ? `struct { ${partes.map((tipo, i) => `${tipo} ${'abc'.charAt(i)};`).join(' ')} }`
    : `${forma}<${partesDe({ forma, partes }).join(', ')}>`;
