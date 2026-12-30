/**
 * Los rótulos de una lámina de fórmula: de cada símbolo sale una línea hasta su nombre, que va escrito por debajo o
 * por encima, en el renglón en el que quepa y hacia el lado que quepa. Ningún nombre pisa a otro, y ninguna línea
 * atraviesa un nombre ajeno ni le pasa tan cerca que parezca la suya.
 */
export interface Candidato {
  /** De dónde sale la línea. */
  readonly x: number;
  /** Lo que ocupa el nombre escrito. */
  readonly ancho: number;
  /** Por qué lados de la fórmula puede salir. */
  readonly abajo: boolean;
  readonly arriba: boolean;
}

export interface Rotulo {
  readonly izquierda: number;
  readonly abajo: boolean;
  /** 0 es el renglón más cercano a la fórmula. */
  readonly renglon: number;
}

export interface Reparto {
  readonly rotulos: readonly Rotulo[];
  /** Cuántos renglones se usan a cada lado. */
  readonly abajo: number;
  readonly arriba: number;
}

const MAS_RENGLONES = 6;
/** Con pocos símbolos sobran cien. Es para que una fórmula imposible no deje la página pensando. */
const INTENTOS = 20_000;

/** Lo que se deja entre un nombre y lo que tenga al lado. */
const MARGEN = 10;
/** Lo que se deja entre una línea ajena y el principio de un nombre que no tiene ahí la suya. */
const LEJOS = 24;

type Puesto = Rotulo & Pick<Candidato, 'x' | 'ancho'>;

/** Si la línea de otro, al pasar por el renglón de este nombre, lo cruza o se confunde con la suya. */
function confunde({ izquierda, ancho, x }: Puesto, linea: number): boolean {
  const antes = x - izquierda < 1 ? MARGEN : LEJOS;
  return linea > izquierda - antes && linea < izquierda + ancho + MARGEN;
}

function seEstorban(uno: Puesto, otro: Puesto): boolean {
  if (uno.abajo !== otro.abajo) return false;
  if (uno.renglon === otro.renglon)
    return (
      (uno.izquierda < otro.izquierda + otro.ancho + MARGEN &&
        otro.izquierda < uno.izquierda + uno.ancho + MARGEN) ||
      confunde(uno, otro.x) ||
      confunde(otro, uno.x)
    );
  // La línea del que está más lejos pasa por el renglón del otro.
  const [cerca, lejos] = uno.renglon < otro.renglon ? [uno, otro] : [otro, uno];
  return confunde(cerca, lejos.x);
}

/**
 * Reparte los nombres con los menos renglones posibles y, si da igual, por debajo. Cada nombre empieza en su línea y
 * sigue hacia la derecha; si ahí no cabe, acaba en ella. `null` si no hay manera.
 */
export function repartirRotulos(candidatos: readonly Candidato[], ancho: number): Reparto | null {
  let intentos = INTENTOS;
  const dentro = (izquierda: number, suyo: number): number => Math.max(0, Math.min(izquierda, ancho - suyo));

  const colocar = (puestos: readonly Puesto[], abajo: number, arriba: number): readonly Puesto[] | null => {
    const candidato = candidatos[puestos.length];
    if (candidato === undefined) return puestos;
    const { x, ancho: suyo } = candidato;
    const renglones = [
      ...Array.from({ length: candidato.abajo ? abajo : 0 }, (_, renglon) => ({ abajo: true, renglon })),
      ...Array.from({ length: candidato.arriba ? arriba : 0 }, (_, renglon) => ({ abajo: false, renglon })),
    ];
    for (const izquierda of new Set([dentro(x, suyo), dentro(x - suyo, suyo)])) {
      for (const renglon of renglones) {
        intentos -= 1;
        if (intentos < 0) return null;
        const puesto = { ...renglon, izquierda, x, ancho: suyo };
        if (puestos.some((otro) => seEstorban(puesto, otro))) continue;
        const todos = colocar([...puestos, puesto], abajo, arriba);
        if (todos !== null) return todos;
      }
    }
    return null;
  };

  for (let total = 0; total <= MAS_RENGLONES; total += 1) {
    for (let arriba = 0; arriba <= total; arriba += 1) {
      const puestos = colocar([], total - arriba, arriba);
      if (puestos === null) continue;
      return {
        rotulos: puestos.map(({ izquierda, abajo, renglon }) => ({ izquierda, abajo, renglon })),
        abajo: total - arriba,
        arriba,
      };
    }
  }
  return null;
}
