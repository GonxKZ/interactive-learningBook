/** Las cuentas del diagrama, sin nada de pantalla: por dónde va cada cable y qué se cambia de sitio con qué. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Etapa, Fila } from '#dominio/instrumentos/ins-diagrama-de-ciclos/diagrama.ts';
import type { Estado, Hueco, Linea } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import { escribirInstruccion } from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';
import type { Instruccion, Registro } from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';

export const idDeEtapa = ({ id }: Linea, etapa: Etapa): IdPieza => `${id}/${etapa.toLowerCase()}`;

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

// — Los cables ——————————————————————————————————————————————————————————————————————————————

/** Lo que miden un ciclo y una fila en las unidades del dibujo de los cables. */
export const PASO = 100;

/** A qué altura de su fila está la mitad de las casillas. */
const MITAD = 26;
/** Lo que entra el cable en cada casilla. */
const ENTRA = 16;

export interface Cable {
  /** La que necesita el dato y la que lo da, que es como lo cuenta el motor. */
  readonly de: IdPieza;
  readonly a: IdPieza;
  readonly clase: 'atajo' | 'banco';
  /** El ciclo en que llega. */
  readonly llega: number;
  readonly camino: string;
}

const altura = (fila: number): number => fila * PASO + MITAD;

/** Del final de una casilla al principio de otra que empieza justo después: baja por la raya que las separa. */
const porElAtajo = (ciclo: number, de: number, a: number): string =>
  `M${(ciclo - 1) * PASO - ENTRA} ${altura(de)}h${ENTRA}V${altura(a)}h${ENTRA}`;

/** De WB a ID en el mismo ciclo: el banco se escribe en la primera mitad y se lee en la segunda. */
const porElBanco = (ciclo: number, de: number, a: number): string =>
  `M${(ciclo - 0.5) * PASO} ${altura(de)}V${altura(a)}`;

/** Lo que cada instrucción recibe de otra sin que haya pasado tiempo por medio. */
export function cablesDe({ programa, diagrama: { filas } }: Estado): readonly Cable[] {
  return filas.flatMap(({ tramos, usa }, lugar) =>
    usa.flatMap(({ de, atajo }): readonly Cable[] => {
      const [suya, otra, productora] = [programa[lugar], programa[de], filas[de]];
      if (suya === undefined || otra === undefined || productora === undefined) return [];
      const relacion = { de: suya.id, a: otra.id };
      const [ejecuta] = tramos.EX;
      if (atajo !== null)
        return [{ ...relacion, clase: 'atajo', llega: ejecuta, camino: porElAtajo(ejecuta, de, lugar) }];
      const [, lee] = tramos.ID;
      return productora.tramos.WB[0] === lee
        ? [{ ...relacion, clase: 'banco', llega: lee, camino: porElBanco(lee, de, lugar) }]
        : [];
    }),
  );
}

// — Cambiar de sitio ————————————————————————————————————————————————————————————————————————

/** Si el programa ya no es el del principio, y entonces se puede volver a él. */
export const haCambiado = ({ original, programa }: Estado): boolean =>
  programa.some((linea, lugar) => linea !== original[lugar]);

/** En qué momento está una etapa en el ciclo que se ve: por llegar, ahora o ya hecha. */
export function cuando({ tramos }: Fila, etapa: Etapa, ciclo: number): 'luego' | 'ahora' | 'hecha' {
  const [primero, ultimo] = tramos[etapa];
  if (ciclo < primero) return 'luego';
  return ciclo > ultimo ? 'hecha' : 'ahora';
}
