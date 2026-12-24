/** La rueda de los restos y las cuentas de cada paso, en números que la hoja de estilos coloca. */
import { BASE, buscadoDe, pesoDe } from '#dominio/instrumentos/ins-hash-rodante/motor.ts';
import type { Estado, Hallazgo } from '#dominio/instrumentos/ins-hash-rodante/motor.ts';

/** El lado del dibujo de la rueda, en sus propias unidades, y sus radios. */
export const LADO = 240;
const CENTRO = LADO / 2;
export const RADIO = 72;
const PRIMER_PUNTO = 80;
const ENTRE_PUNTOS = 4.6;
/** Con más, las marcas no se distinguen. */
const MARCAS_QUE_SE_VEN = 100;
/** Con más, los números no caben alrededor. */
const NUMEROS_QUE_CABEN = 12;

const redondo = (numero: number): number => Math.round(numero * 100) / 100;

/** El punto de la rueda que está a esa parte de la vuelta, con el cero arriba. */
function enLaRueda(parte: number, radio: number): { readonly x: number; readonly y: number } {
  const angulo = parte * 2 * Math.PI;
  return { x: redondo(CENTRO + radio * Math.sin(angulo)), y: redondo(CENTRO - radio * Math.cos(angulo)) };
}

export interface Marca {
  readonly resto: number;
  readonly dentro: { readonly x: number; readonly y: number };
  readonly fuera: { readonly x: number; readonly y: number };
  readonly numero: { readonly x: number; readonly y: number } | null;
}

export function marcasDe(divisor: number): readonly Marca[] {
  const cuantas = divisor > MARCAS_QUE_SE_VEN ? 1 : divisor;
  return Array.from({ length: cuantas }, (_, resto) => ({
    resto,
    dentro: enLaRueda(resto / divisor, RADIO - (divisor <= NUMEROS_QUE_CABEN ? 9 : 6)),
    fuera: enLaRueda(resto / divisor, RADIO),
    numero: resto === 0 || divisor <= NUMEROS_QUE_CABEN ? enLaRueda(resto / divisor, RADIO - 20) : null,
  }));
}

/** La cuña que señala el resto que se busca, por dentro del borde. */
export function cunaDe({ configuracion }: Estado): string {
  const parte = buscadoDe(configuracion) / configuracion.divisor;
  const [punta, izquierda, derecha] = [
    enLaRueda(parte, RADIO),
    enLaRueda(parte - 0.028, RADIO + 13),
    enLaRueda(parte + 0.028, RADIO + 13),
  ];
  return [punta, izquierda, derecha].map(({ x, y }) => `${String(x)},${String(y)}`).join(' ');
}

export interface Punto {
  readonly x: number;
  readonly y: number;
  readonly hallazgo: Hallazgo;
}

/** Los restos que ya han salido, cada uno en su sitio de la rueda. Si caen en el mismo, uno encima de otro. */
export const puntosDe = ({ configuracion: { divisor }, sitios }: Estado): readonly Punto[] =>
  sitios.map(({ resto, hallazgo }, i) => {
    const debajo = sitios.slice(0, i).filter((otro) => otro.resto === resto).length;
    // La cuña ocupa el principio de su montón.
    const desde = PRIMER_PUNTO + (hallazgo === 'distinto' ? 0 : 9);
    return { ...enLaRueda(resto / divisor, desde + debajo * ENTRE_PUNTOS), hallazgo };
  });

/**
 * De dónde a dónde gira la aguja, en vueltas. Quitar una cifra la lleva hacia atrás, y ponerla, hacia delante.
 * Multiplicar por diez son nueve veces más de lo que ya había girado, con las vueltas enteras que salgan.
 */
export function giroDe(estado: Estado, anterior: Estado | null): readonly [number, number] {
  const { divisor } = estado.configuracion;
  const ahora = estado.resto / divisor;
  const antes = (anterior ?? estado).resto / divisor;
  if (estado.fase === 'correr') return [antes, ahora > antes ? ahora - 1 : ahora];
  if (estado.fase === 'meter') return [antes, antes * BASE];
  return [antes, ahora < antes ? ahora + 1 : ahora];
}

export interface Cuentas {
  /** La cifra que sale y la que entra en el último avance, o en el primero si aún no ha habido ninguno. */
  readonly sale: string;
  readonly entra: string;
  readonly peso: number;
  /** La cuenta que se acaba de hacer. */
  readonly ahora: 'sale' | 'corre' | 'entra' | null;
}

export function cuentasDe({ configuracion, fase, sitio }: Estado): Cuentas {
  const { texto, patron } = configuracion;
  const desde = fase === 'correr' || fase === 'meter' ? sitio : Math.max(sitio - 1, 0);
  const ahora =
    fase === 'correr' ? 'sale' : fase === 'meter' ? 'corre' : fase === 'mirar' && sitio > 0 ? 'entra' : null;
  return {
    sale: texto[desde] ?? '',
    entra: texto[desde + patron.length] ?? '',
    peso: pesoDe(configuracion),
    ahora,
  };
}
