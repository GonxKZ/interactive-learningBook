/**
 * Dónde va cada estado y cada paso. Un trozo es una caja con la entrada a la izquierda y la salida a la derecha, y las
 * cajas se meten unas en otras igual que las operaciones de la expresión. Nada depende de lo que se haya montado ya, así
 * que montar un trozo no mueve a los demás.
 */
import type { Automata, Paso } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';

/** Lo que mide de ancho un estado: un punto y, cuando se enciende o se nombra, un redondel en el que cabe su número. */
export const PUNTO = 7;
export const LLENO = 14.5;
/** De centro a centro, lo que hay entre dos estados seguidos. Llenos los dos, se tocan sin pisarse. */
const SEGUIDOS = 14.6;
const ENTRE = SEGUIDOS - PUNTO;
/** Entre un punto y la ficha de unas letras. */
const HASTA_LA_FICHA = 4;
/** Con esto, dos letras de dos caminos quedan a más de un dedo una de otra. */
const FILA = 27;
/** Lo que mide de alto la ficha de unas letras. */
export const FICHA = 17;
/** Lo que se aparta de lo de dentro el camino que vuelve, por arriba, y el que se lo salta, por abajo. */
const VUELTA = 11;
const LETRA = 6;
/** Alrededor de todo, para que quepa un estado lleno en el borde y, a la derecha, el anillo del final. */
const MARGEN = { izquierda: 4.25, derecha: 6, arriba: 1 } as const;
/** Lo que se aparta de los demás el final, si está a su altura, para que tampoco los pise su anillo. */
const ANILLO = 2;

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
  /** Los que rodean dicen hacia dónde van. Los demás van todos a la derecha. */
  readonly punta?: string;
}
export interface Plano {
  readonly ancho: number;
  readonly alto: number;
  /** El centro de cada estado, por su número. */
  readonly estados: readonly Punto[];
  /** En qué trozo se pone cada estado. El principio no es de ninguno. */
  readonly deQuien: readonly (number | null)[];
  readonly caminos: readonly Camino[];
  /** La caja de cada trozo, para comprobar que están unas dentro de otras. */
  readonly cajas: readonly (Punto & { readonly ancho: number; readonly alto: number })[];
}

interface Medida {
  readonly ancho: number;
  readonly alto: number;
  /** A qué altura están la entrada y la salida, desde arriba. */
  readonly eje: number;
}

const anchoDeFicha = (escrita: string): number => Math.max(15, Array.from(escrita).length * LETRA + 4.5);
const recto = (de: Punto, a: Punto): string => `M${de.x} ${de.y}H${a.x}`;
/** Cambia de altura en un sitio muy corto, el que hay entre dos columnas. */
const dobla = (desde: Punto, hasta: Punto): string => {
  const medio = (desde.x + hasta.x) / 2;
  return `C${medio} ${desde.y} ${medio} ${hasta.y} ${hasta.x} ${hasta.y}`;
};
/** Va por `y`, que está por encima o por debajo de todo lo que rodea. */
const rodeo = (de: Punto, a: Punto, y: number): Pick<Camino, 'd' | 'punta'> => {
  const lado = Math.sign(a.x - de.x);
  const esquina = 4 + Math.min(8, Math.abs(y - de.y) / 2);
  const medio = (de.x + a.x) / 2;
  return {
    d: `M${de.x} ${de.y}Q${de.x + lado * 2} ${y} ${de.x + lado * esquina} ${y}H${a.x - lado * esquina}Q${a.x - lado * 2} ${y} ${a.x} ${a.y}`,
    punta: `M${medio - lado * 2.5} ${y - 3}l${lado * 5} 3l${-lado * 5} 3z`,
  };
};

const hechos = new WeakMap<Automata, Plano>();
/** El plano de un autómata. El autómata no cambia en toda la historia, así que se hace una vez. */
export function planoDe(automata: Automata): Plano {
  const suyo = hechos.get(automata) ?? repartir(automata);
  hechos.set(automata, suyo);
  return suyo;
}

const NADA: Medida = { ancho: 0, alto: 0, eje: 0 };

function repartir({ trozos, pasos, estados: cuantos, principio, final }: Automata): Plano {
  const medidas = trozos.reduce<readonly Medida[]>((hechas, { expresion, dentro, sale }) => {
    const [a = NADA, b = NADA] = dentro.map((otro) => hechas[otro] ?? NADA);
    const medida = ((): Medida => {
      switch (expresion.clase) {
        case 'vacia':
          return { ancho: 2 * PUNTO + 14, alto: FILA, eje: FILA / 2 };
        case 'letra':
          return {
            ancho: 2 * (PUNTO + HASTA_LA_FICHA) + anchoDeFicha(expresion.escrita),
            alto: FILA,
            eje: FILA / 2,
          };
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
            ancho: Math.max(a.ancho, b.ancho) + 2 * SEGUIDOS,
            alto: a.alto + b.alto,
            eje: (a.eje + a.alto + b.eje) / 2,
          };
        case 'repetida':
          return {
            ancho: a.ancho + 2 * SEGUIDOS + (sale === final ? ANILLO : 0),
            alto: a.alto + 2 * VUELTA,
            eje: a.eje + VUELTA,
          };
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
    const libre = (
      de: number,
      hasta: number,
      como: (uno: Punto, otro: Punto) => string | Pick<Camino, 'd' | 'punta'>,
    ): void => {
      const [desde, llega] = [estados[de], estados[hasta]];
      if (desde === undefined || llega === undefined) return;
      const hecho = como(desde, llega);
      caminos.push({
        paso: deA(de, hasta),
        trozo: lugar,
        ...(typeof hecho === 'string' ? { d: hecho } : hecho),
      });
    };
    const [a, b] = dentro.map((cual) => ({ cual, suyo: trozos[cual], mide: medidas[cual] ?? NADA }));
    if (expresion.clase === 'seguidas') {
      if (a?.suyo === undefined || b?.suyo === undefined) return;
      poner(a.cual, x, y - a.mide.eje);
      poner(b.cual, x + a.mide.ancho + ENTRE, y - b.mide.eje);
      libre(a.suyo.sale, b.suyo.entra, recto);
      return;
    }
    const [izquierda, derecha] = [x + PUNTO / 2, x + ancho - PUNTO / 2];
    estados[entra] = { x: izquierda, y };
    estados[sale] = { x: derecha, y };
    deQuien[entra] = lugar;
    deQuien[sale] = lugar;
    switch (expresion.clase) {
      case 'vacia':
        libre(entra, sale, recto);
        return;
      case 'letra': {
        const suyo = anchoDeFicha(expresion.escrita);
        caminos.push({
          paso: deA(entra, sale),
          trozo: lugar,
          d: recto({ x: izquierda, y }, { x: derecha, y }),
          ficha: { x: x + (ancho - suyo) / 2, y: y - FICHA / 2, ancho: suyo, escrita: expresion.escrita },
        });
        return;
      }
      case 'una-u-otra': {
        // Los dos caminos cambian de altura en las mismas dos columnas, y entre ellas van rectos: así no se cruzan.
        let techo = arriba;
        for (const una of [a, b]) {
          if (una?.suyo === undefined) return;
          poner(una.cual, x + (ancho - una.mide.ancho) / 2, techo);
          techo += una.mide.alto;
          libre(entra, una.suyo.entra, (de, hasta) => {
            const columna = { x: izquierda + SEGUIDOS, y: hasta.y };
            return `M${de.x} ${de.y}${dobla(de, columna)}H${hasta.x}`;
          });
          libre(una.suyo.sale, sale, (de, hasta) => {
            const columna = { x: derecha - SEGUIDOS, y: de.y };
            return `M${de.x} ${de.y}H${columna.x}${dobla(columna, hasta)}`;
          });
        }
        return;
      }
      case 'repetida': {
        if (a?.suyo === undefined) return;
        poner(a.cual, x + SEGUIDOS, arriba + VUELTA);
        libre(entra, a.suyo.entra, recto);
        libre(a.suyo.sale, sale, recto);
        libre(a.suyo.sale, a.suyo.entra, (de, hasta) => rodeo(de, hasta, arriba + 3));
        libre(entra, sale, (de, hasta) => rodeo(de, hasta, arriba + alto - 3));
      }
    }
  }

  const ultimo = trozos.length - 1;
  const entera = medidas[ultimo] ?? NADA;
  const { izquierda, derecha, arriba } = MARGEN;
  poner(ultimo, izquierda + SEGUIDOS, arriba);
  const desde = { x: izquierda + PUNTO / 2, y: arriba + entera.eje };
  estados[principio] = desde;
  const primero = trozos[ultimo]?.entra ?? -1;
  const llega = estados[primero];
  if (llega !== undefined)
    caminos.push({ paso: deA(principio, primero), trozo: ultimo, d: recto(desde, llega) });
  return {
    ancho: izquierda + SEGUIDOS + entera.ancho + derecha,
    alto: entera.alto + 2 * arriba,
    estados,
    deQuien,
    caminos,
    cajas,
  };
}
