/** Las cuentas del dibujo: dónde cae cada cosa en la regla y qué bits hay que tener a la vista. */
import { FORMATOS, valorDe } from '#dominio/laboratorios/lab01/comun/flotante.ts';
import type { FormatoFlotante } from '#dominio/laboratorios/lab01/comun/flotante.ts';
import type { Racional } from '#dominio/laboratorios/lab01/comun/racional.ts';
import type { EstadoDeFlotante } from '#dominio/laboratorios/lab01/coma-flotante/estado.ts';
import { lugarEnElHueco, reglaDe } from '#dominio/laboratorios/lab01/coma-flotante/piezas.ts';
import { bitsDe, formatoDe } from '#dominio/laboratorios/lab01/coma-flotante/programa.ts';

/** Con seis cifras sobra para un dibujo, y así no se pasa por números que un `number` no puede guardar. */
export const aNumero = ({ num, den }: Racional): number => Number((num * 1_000_000n) / den) / 1_000_000;

/** Dónde están las dos marcas en el ancho de la regla, de 0 a 1. Si el resultado cae justo en una, hay una sola. */
const MARCAS = [0.2, 0.8] as const;
const EN_MEDIO = 0.5;
/** Donde espera el alfiler antes de clavarse. */
const FUERA = 0.97;

export interface EnElDibujo {
  readonly abajo: number;
  readonly arriba: number;
  readonly exacto: number;
  readonly alfiler: number;
  /** Si el resultado exacto es un número que existe. */
  readonly justo: boolean;
  /** Si se sabe ya dónde cae. */
  readonly seSabe: boolean;
}

export function colocar(estado: EstadoDeFlotante): EnElDibujo {
  const regla = reglaDe(estado);
  if (regla === null) {
    const [abajo, arriba] = MARCAS;
    return { abajo, arriba, exacto: EN_MEDIO, alfiler: FUERA, justo: false, seSabe: false };
  }
  const justo = regla.abajo === regla.arriba;
  const [abajo, arriba] = justo ? [EN_MEDIO, EN_MEDIO] : MARCAS;
  const lugar = justo ? null : lugarEnElHueco(estado);
  const exacto = lugar === null ? EN_MEDIO : abajo + (arriba - abajo) * aNumero(lugar);
  const { elegido } = regla;
  return {
    abajo,
    arriba,
    exacto,
    alfiler: dondeSeClava(elegido, regla.abajo, abajo, arriba),
    justo,
    seSabe: true,
  };
}

function dondeSeClava(elegido: bigint | null, laDeAbajo: bigint, abajo: number, arriba: number): number {
  if (elegido === null) return FUERA;
  return elegido === laDeAbajo ? abajo : arriba;
}

/**
 * El bit que hay que tener a la vista en una tira que no cabe entera. Antes de empezar, el del signo. Al comparar, el
 * primero en el que se distinguen las dos variables. Si no, el último de la fracción, que es lo que cambia al redondear.
 */
export function bitALaVista(estado: EstadoDeFlotante, nombre: string): number {
  const f = formatoDe(estado);
  if (estado.linea === 0 && estado.cuenta === null) return f.anchura - 1;
  const compara = [estado.lineas[estado.linea], estado.lineas[estado.linea - 1]].find(
    (linea) => linea?.clase === 'compara',
  );
  if (compara?.clase !== 'compara' || (compara.a !== nombre && compara.b !== nombre)) return 0;
  const distintos = bitsDe(estado, compara.a) ^ bitsDe(estado, compara.b);
  return distintos === 0n ? f.anchura - 1 : distintos.toString(2).length - 1;
}

/** El último valor finito de 8 bits. */
const TOPE = 240;

/** Las marcas de la regla entera de 8 bits por las que ya se ha pasado, de 0 a 1, sin los negativos. */
export function marcasVistas(hasta: bigint, tope: number = TOPE): readonly number[] {
  const f: FormatoFlotante = FORMATOS['ocho-bits'];
  const marcas: number[] = [];
  for (let patron = 0n; patron <= hasta && patron < f.infinito; patron += 1n) {
    const valor = valorDe(f, patron);
    if (valor === null) continue;
    const donde = aNumero(valor) / tope;
    if (donde <= 1) marcas.push(donde);
  }
  return marcas;
}
