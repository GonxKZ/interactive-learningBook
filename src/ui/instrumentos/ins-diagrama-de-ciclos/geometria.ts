/** Las cuentas del diagrama, sin nada de pantalla: qué ciclos ocupa cada tira, por dónde va cada cable y qué se cambia. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { dibujar, ETAPAS } from '#dominio/instrumentos/ins-diagrama-de-ciclos/diagrama.ts';
import type { Etapa, Fila } from '#dominio/instrumentos/ins-diagrama-de-ciclos/diagrama.ts';
import type { Estado, Hueco, Linea } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import { escribirInstruccion } from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';
import type { Instruccion, Registro } from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';

// — El texto, con sus registros —————————————————————————————————————————————————————————————

/** Un trozo del texto de una instrucción. Si es un registro, dice en qué hueco va. */
export interface Trozo {
  readonly texto: string;
  readonly registro: { readonly hueco: Hueco; readonly cual: Registro } | null;
}

/** En qué orden se escriben los registros de cada operación. */
const ORDEN: Readonly<Record<Instruccion['operacion'], readonly Hueco[]>> = {
  add: ['rd', 'rs1', 'rs2'],
  sub: ['rd', 'rs1', 'rs2'],
  xor: ['rd', 'rs1', 'rs2'],
  addi: ['rd', 'rs1'],
  lw: ['rd', 'rs1'],
  sw: ['rs2', 'rs1'],
};

export function trozosDe(instruccion: Instruccion): readonly Trozo[] {
  const huecos = [...ORDEN[instruccion.operacion]];
  const [operacion = '', ...resto] = escribirInstruccion(instruccion)
    .split(/\b([a-z]\w*)\b/u)
    .slice(1);
  return [
    { texto: operacion, registro: null },
    ...resto.flatMap((texto): readonly Trozo[] => {
      if (texto === '') return [];
      const hueco = /^[a-z]/u.test(texto) ? huecos.shift() : undefined;
      const cual = hueco === undefined ? null : instruccion[hueco];
      return [{ texto, registro: hueco === undefined || cual === null ? null : { hueco, cual } }];
    }),
  ];
}

// — Las tiras ———————————————————————————————————————————————————————————————————————————————

export interface Casilla {
  readonly etapa: Etapa;
  readonly ciclos: number;
  /** Cómo está en el ciclo que se ve. */
  readonly cuando: 'luego' | 'ahora' | 'hecha';
  /** Por dónde le llega un registro de otra, si no ha pasado tiempo por medio. */
  readonly llega: Cable['clase'] | null;
  /** El registro por el que se queda de más. Vacío si es que la de delante no se mueve. */
  readonly espera: string | null;
}

export interface Tira {
  readonly linea: Linea;
  /** Los ciclos que pasan antes de que entre. */
  readonly entra: number;
  readonly dura: number;
  readonly casillas: readonly Casilla[];
  /** Cuántos ciclos suyos pasan hasta que sale de ella el primer cable. Su texto cabe antes. */
  readonly libres: number;
}

/** En qué momento está una etapa en el ciclo que se ve: por llegar, ahora o ya hecha. */
export function cuando({ tramos }: Fila, etapa: Etapa, ciclo: number): Casilla['cuando'] {
  const [primero, ultimo] = tramos[etapa];
  if (ciclo < primero) return 'luego';
  return ciclo > ultimo ? 'hecha' : 'ahora';
}

export function tirasDe(estado: Estado): readonly Tira[] {
  const { programa, ciclo, diagrama } = estado;
  const cables = cablesDe(estado);
  return programa.flatMap((linea, lugar): readonly Tira[] => {
    const fila = diagrama.filas[lugar];
    if (fila === undefined) return [];
    const { tramos, espera } = fila;
    const [entra] = tramos.IF;
    const llegan = cables.filter(({ de }) => de === linea.id);
    const casillas = ETAPAS.map((etapa): Casilla => {
      const [primero, ultimo] = tramos[etapa];
      const recibe = etapa === 'EX' ? 'atajo' : etapa === 'ID' ? 'banco' : null;
      return {
        etapa,
        ciclos: ultimo - primero + 1,
        cuando: cuando(fila, etapa, ciclo),
        llega: llegan.find(({ clase }) => clase === recibe)?.clase ?? null,
        espera: ultimo === primero ? null : etapa === 'ID' ? (espera?.registro ?? '') : '',
      };
    });
    const salen = cables.filter(({ a, clase }) => a === linea.id && clase === 'atajo');
    const dura = tramos.WB[1] - entra + 1;
    return [
      {
        linea,
        entra: entra - 1,
        dura,
        casillas,
        libres: Math.min(dura, ...salen.map(({ llega }) => llega - entra)),
      },
    ];
  });
}

const soloInstrucciones = (lineas: readonly Linea[]): readonly Instruccion[] =>
  lineas.map(({ instruccion }) => instruccion);

/**
 * Los ciclos que caben en la regla. Son los que tardaba el programa del principio, y así se ve lo que se gana al
 * cambiarlo. Con el mismo programa en dos cauces, la regla es la misma en los dos.
 */
export function ciclosDeLaRegla({ original, atajos, diagrama }: Estado, enLosDos: boolean): number {
  const cauces = enLosDos ? [true, false] : [atajos];
  const alPrincipio = cauces.map((con) => dibujar(soloInstrucciones(original), con).ciclos);
  return Math.max(diagrama.ciclos, ...alPrincipio);
}

// — Los cables ——————————————————————————————————————————————————————————————————————————————

/** Lo que miden un ciclo y una fila en las unidades del dibujo de los cables. */
export const PASO = 100;
/** Hasta dónde llegan las casillas en su fila. Debajo va el texto. */
const PIE_DE_LAS_CASILLAS = 52;
export const ALTO_DE_CASILLA = PIE_DE_LAS_CASILLAS / PASO;
/** A qué distancia de la raya entre dos ciclos sale y entra un cable. */
const ORILLA = 12;
/** Lo que se aparta de las casillas para cambiar de lado. */
const HOLGURA = 8;

export interface Cable {
  /** La que necesita el dato y la que lo da, que es como lo cuenta el motor. */
  readonly de: IdPieza;
  readonly a: IdPieza;
  readonly clase: 'atajo' | 'banco';
  /** El ciclo en que llega. */
  readonly llega: number;
  /** De la que lo necesita a la que lo da, en el sentido de la relación. */
  readonly camino: string;
}

/**
 * Entra por arriba en la casilla de la fila `de`, en `entra`, y viene de debajo de la casilla de `a`, en `sale`. Si hay
 * otras tiras en medio, las cruza por la raya entre dos ciclos, para no tachar el nombre de ninguna etapa.
 */
function caminoDe(de: number, a: number, entra: number, sale: number, raya: number): string {
  const [arriba, abajo] = [a * PASO + PIE_DE_LAS_CASILLAS, de * PASO];
  const cruza = de - a > 1 ? `V${abajo - HOLGURA}H${raya}` : '';
  return `M${entra} ${abajo}${cruza}V${arriba + HOLGURA}H${sale}V${arriba}`;
}

/** Lo que cada instrucción recibe de otra sin que haya pasado tiempo por medio. */
export function cablesDe({ programa, diagrama: { filas } }: Estado): readonly Cable[] {
  return filas.flatMap(({ tramos, usa }, lugar) =>
    usa.flatMap(({ de, atajo }): readonly Cable[] => {
      const [suya, otra, productora] = [programa[lugar], programa[de], filas[de]];
      if (suya === undefined || otra === undefined || productora === undefined) return [];
      const relacion = { de: suya.id, a: otra.id };
      if (atajo !== null) {
        // Sale al acabar un ciclo y entra al empezar el siguiente.
        const [ejecuta] = tramos.EX;
        const raya = (ejecuta - 1) * PASO;
        const camino = caminoDe(lugar, de, raya + ORILLA, raya - ORILLA, raya);
        return [{ ...relacion, clase: 'atajo', llega: ejecuta, camino }];
      }
      const [, lee] = tramos.ID;
      if (productora.tramos.WB[0] !== lee) return [];
      // En el mismo ciclo: el banco se escribe en la primera mitad y se lee en la segunda.
      const [acaba, empieza] = [lee * PASO, (lee - 1) * PASO];
      const camino = caminoDe(lugar, de, acaba - ORILLA, empieza + ORILLA, acaba);
      return [{ ...relacion, clase: 'banco', llega: lee, camino }];
    }),
  );
}

// — Cambiar el programa —————————————————————————————————————————————————————————————————————

/** La tira que está en la mano mientras el lector no coja otra: la que hace perder ciclos, o la primera. */
export function laQueEspera({ programa, diagrama: { filas } }: Estado): Linea | undefined {
  return programa.find((_, lugar) => (filas[lugar]?.espera ?? null) !== null) ?? programa[0];
}
