/**
 * Dónde va cada estado y cada paso. Un trozo es una caja con la entrada a la izquierda y la salida a la derecha, y las
 * cajas se meten unas en otras igual que las operaciones de la expresión. Nada depende de lo que se haya montado ya, así
 * que montar un trozo no mueve a los demás.
 */
import type { Automata, Paso } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';

/** Lo que mide un estado de ancho. */
export const PUNTO = 7;
const ENTRE = 6;
const CURVA = 9;
/** Con esto, dos letras de dos caminos quedan a más de un dedo una de otra. */
const FILA = 28;
/** Lo que mide de alto la ficha de unas letras. */
export const FICHA = 19;
/** Lo que se aparta de lo de dentro el camino que vuelve, por arriba, y el que se lo salta, por abajo. */
const VUELTA = 11;
const LETRA = 7.7;

export interface Punto {
  readonly x: number;
  readonly y: number;
}
export interface Camino {
  /** Qué paso del autómata es, por su lugar. */
  readonly paso: number;
  /** En qué trozo se pone. */
  readonly trozo: number;
  readonly d: string;
  /** Si es de los que se dan leyendo: la ficha con las letras, en medio del camino. */
  readonly ficha?: {
    readonly x: number;
    readonly y: number;
    readonly ancho: number;
    readonly escrita: string;
  };
}
export interface Plano {
  readonly ancho: number;
  readonly alto: number;
  /** El centro de cada estado, por su número. */
  readonly estados: readonly Punto[];
  /** En qué trozo se pone cada estado. El principio no es de ninguno. */
  readonly deQuien: readonly (number | null)[];
  readonly caminos: readonly Camino[];
  /** La caja de cada trozo, para señalarlo entero. */
  readonly cajas: readonly (Punto & { readonly ancho: number; readonly alto: number })[];
}

interface Medida {
  readonly ancho: number;
  readonly alto: number;
  /** A qué altura están la entrada y la salida, desde arriba. */
  readonly eje: number;
}

const anchoDeFicha = (escrita: string): number => Math.max(17, Array.from(escrita).length * LETRA + 7);
const recto = (de: Punto, a: Punto): string => `M${de.x} ${de.y}H${a.x}`;
/** Sale en horizontal, cambia de altura y llega en horizontal. */
const suave = (de: Punto, a: Punto): string => {
  const medio = (de.x + a.x) / 2;
  return `M${de.x} ${de.y}C${medio} ${de.y} ${medio} ${a.y} ${a.x} ${a.y}`;
};
/** Va por `y`, que está por encima o por debajo de todo lo que rodea. */
const rodeo = (de: Punto, a: Punto, y: number): string => {
  const lado = Math.sign(a.x - de.x);
  const dobla = 4 + Math.min(8, Math.abs(y - de.y) / 2);
  return `M${de.x} ${de.y}Q${de.x + lado * 2} ${y} ${de.x + lado * dobla} ${y}H${a.x - lado * dobla}Q${a.x - lado * 2} ${y} ${a.x} ${a.y}`;
};

const hechos = new WeakMap<Automata, Plano>();
/** El plano de un autómata. El autómata no cambia en toda la historia, así que se hace una vez. */
export function planoDe(automata: Automata): Plano {
  const suyo = hechos.get(automata) ?? repartir(automata);
  hechos.set(automata, suyo);
  return suyo;
}

function repartir({ trozos, pasos, estados: cuantos, principio }: Automata): Plano {
  const medidas = trozos.reduce<readonly Medida[]>((hechas, { expresion, dentro }) => {
    const suyas = dentro.map((otro) => hechas[otro] ?? { ancho: 0, alto: 0, eje: 0 });
    const [a = { ancho: 0, alto: 0, eje: 0 }, b = a] = suyas;
    const medida = ((): Medida => {
      switch (expresion.clase) {
        case 'vacia':
          return { ancho: 2 * PUNTO + 14, alto: FILA, eje: FILA / 2 };
        case 'letra':
          return { ancho: 2 * PUNTO + 6 + anchoDeFicha(expresion.escrita), alto: FILA, eje: FILA / 2 };
        case 'seguidas': {
          const eje = Math.max(a.eje, b.eje);
          return {
            ancho: a.ancho + ENTRE + b.ancho,
            alto: eje + Math.max(a.alto - a.eje, b.alto - b.eje),
            eje,
          };
        }
        case 'una-u-otra':
          return {
            ancho: Math.max(a.ancho, b.ancho) + 2 * (PUNTO + CURVA),
            alto: a.alto + b.alto,
            eje: (a.eje + a.alto + b.eje) / 2,
          };
        case 'repetida':
          return { ancho: a.ancho + 2 * (PUNTO + CURVA), alto: a.alto + 2 * VUELTA, eje: a.eje + VUELTA };
      }
    })();
    return [...hechas, medida];
  }, []);

  const estados: Punto[] = Array.from({ length: cuantos }, () => ({ x: 0, y: 0 }));
  const deQuien: (number | null)[] = Array.from({ length: cuantos }, () => null);
  const cajas = trozos.map(() => ({ x: 0, y: 0, ancho: 0, alto: 0 }));
  const caminos: Camino[] = [];
  const deA = (de: number, a: number): number =>
    pasos.findIndex(
      (paso: Paso, i) => paso.de === de && paso.a === a && !caminos.some((otro) => otro.paso === i),
    );

  function poner(lugar: number, x: number, arriba: number): void {
    const trozo = trozos[lugar];
    const medida = medidas[lugar];
    if (trozo === undefined || medida === undefined) return;
    const { expresion, entra, sale, dentro } = trozo;
    const { ancho, alto, eje } = medida;
    const y = arriba + eje;
    cajas[lugar] = { x, y: arriba, ancho, alto };
    const [a = -1, b = -1] = dentro;
    const [deA_, deB] = [medidas[a], medidas[b]];
    const libre = (de: number, hasta: number, d: (uno: Punto, otro: Punto) => string): void => {
      const [desde, llega] = [estados[de], estados[hasta]];
      if (desde !== undefined && llega !== undefined)
        caminos.push({ paso: deA(de, hasta), trozo: lugar, d: d(desde, llega) });
    };
    if (expresion.clase === 'seguidas') {
      if (deA_ === undefined || deB === undefined) return;
      poner(a, x, y - deA_.eje);
      poner(b, x + deA_.ancho + ENTRE, y - deB.eje);
      libre(trozos[a]?.sale ?? -1, trozos[b]?.entra ?? -1, recto);
      return;
    }
    estados[entra] = { x: x + PUNTO / 2, y };
    estados[sale] = { x: x + ancho - PUNTO / 2, y };
    deQuien[entra] = lugar;
    deQuien[sale] = lugar;
    if (expresion.clase === 'vacia') libre(entra, sale, recto);
    if (expresion.clase === 'letra') {
      const suyo = anchoDeFicha(expresion.escrita);
      caminos.push({
        paso: deA(entra, sale),
        trozo: lugar,
        d: recto({ x: x + PUNTO / 2, y }, { x: x + ancho - PUNTO / 2, y }),
        ficha: { x: x + (ancho - suyo) / 2, y: y - FICHA / 2, ancho: suyo, escrita: expresion.escrita },
      });
    }
    if (expresion.clase === 'una-u-otra' && deA_ !== undefined && deB !== undefined) {
      [
        { cual: a, suya: deA_, y: arriba },
        { cual: b, suya: deB, y: arriba + deA_.alto },
      ].forEach(({ cual, suya, y: alto_ }) => {
        poner(cual, x + (ancho - suya.ancho) / 2, alto_);
        libre(entra, trozos[cual]?.entra ?? -1, suave);
        libre(trozos[cual]?.sale ?? -1, sale, suave);
      });
    }
    if (expresion.clase === 'repetida' && deA_ !== undefined) {
      const suyo = trozos[a];
      poner(a, x + PUNTO + CURVA, arriba + VUELTA);
      if (suyo === undefined) return;
      libre(entra, suyo.entra, recto);
      libre(suyo.sale, sale, recto);
      libre(suyo.sale, suyo.entra, (de, hasta) => rodeo(de, hasta, arriba + 2));
      libre(entra, sale, (de, hasta) => rodeo(de, hasta, arriba + alto - 2));
    }
  }

  const ultimo = trozos.length - 1;
  const entera = medidas[ultimo] ?? { ancho: 0, alto: 0, eje: 0 };
  const margen = PUNTO + ENTRE;
  poner(ultimo, margen, 0);
  estados[principio] = { x: PUNTO / 2, y: entera.eje };
  const primero = estados[trozos[ultimo]?.entra ?? -1];
  if (primero !== undefined)
    caminos.push({
      paso: deA(principio, trozos[ultimo]?.entra ?? -1),
      trozo: ultimo,
      d: recto(estados[principio], primero),
    });
  return { ancho: margen + entera.ancho, alto: entera.alto, estados, deQuien, caminos, cajas };
}
