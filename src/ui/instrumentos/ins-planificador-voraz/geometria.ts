/** Las cuentas del dibujo de `ins-planificador-voraz`: dónde va cada tarea, por dónde pasan las líneas y qué viaja. */
import { tareasDe } from '#dominio/instrumentos/ins-planificador-voraz/grafos.ts';
import type { NombreDeGrafo } from '#dominio/instrumentos/ins-planificador-voraz/grafos.ts';
import {
  cadenaDe,
  cuentasDe,
  situacionDe,
} from '#dominio/instrumentos/ins-planificador-voraz/instrumento.ts';
import type {
  Estado,
  Situacion,
  mesaDelVoraz,
} from '#dominio/instrumentos/ins-planificador-voraz/instrumento.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';

export type Suceso = PropsDeVista<typeof mesaDelVoraz>['sucesos'][number];

/** Una columna por cada tarea que tiene delante la que más espera. Los renglones pueden ser medios. */
export interface Sitio {
  readonly columna: number;
  readonly renglon: number;
}

/** De arriba abajo, el renglón de cada tarea por su número. La columna sale de a cuántas espera en fila. */
const RENGLONES: Readonly<Record<NombreDeGrafo, readonly number[]>> = {
  'ordenar-cuatro': [1, 2, 3, 4, 1.5, 1.5, 3.5, 3.5, 2.5, 2.5, 2.5, 2.5],
  'fila-y-sueltas': [2, 2, 2, 2, 1, 1, 1, 1],
  'tres-filas': [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3],
  bucle: [2.5, 1.5, 3.5, 1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4, 1.5, 3.5, 2.5],
};

/** Las cuatro sueltas no esperan a nadie. Van en un renglón, debajo de la fila, para que se vean de una vez. */
const SUELTAS = 4;

export function sitiosDe(grafo: NombreDeGrafo): readonly Sitio[] {
  const columnas: number[] = [];
  for (const { numero, espera } of tareasDe(grafo)) {
    const detras = Math.max(0, ...espera.map((otra) => columnas[otra - 1] ?? 0)) + 1;
    columnas.push(grafo === 'fila-y-sueltas' && numero <= SUELTAS ? numero : detras);
  }
  return columnas.map((columna, lugar) => ({ columna, renglon: RENGLONES[grafo][lugar] ?? 1 }));
}

export interface Medidas {
  readonly columnas: number;
  readonly renglones: number;
}

export function medidasDelPlano(sitios: readonly Sitio[]): Medidas {
  return {
    columnas: Math.max(...sitios.map(({ columna }) => columna)),
    renglones: Math.max(...sitios.map(({ renglon }) => renglon)),
  };
}

/** De una tarea a la que la espera, por el medio de sus casillas. */
export function lineaDe(desde: Sitio, hasta: Sitio): string {
  const [x1, y1, x2, y2] = [
    desde.columna - 0.5,
    desde.renglon - 0.5,
    hasta.columna - 0.5,
    hasta.renglon - 0.5,
  ];
  const medio = (x1 + x2) / 2;
  return y1 === y2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}C${medio} ${y1} ${medio} ${y2} ${x2} ${y2}`;
}

export interface TareaDibujada extends Sitio {
  readonly numero: number;
  readonly como: Situacion;
  /** El turno en el que se hizo. */
  readonly turno: number | null;
  readonly leFaltan: number;
}

export function tareasDibujadas(estado: Estado): readonly TareaDibujada[] {
  const tareas = tareasDe(estado.grafo);
  const turnoDe = new Map(
    estado.turnos.flatMap((suyas, lugar) => suyas.map((numero) => [numero, lugar + 1] as const)),
  );
  return sitiosDe(estado.grafo).flatMap((sitio, lugar) => {
    const tarea = tareas[lugar];
    if (tarea === undefined) return [];
    return [
      {
        ...sitio,
        numero: tarea.numero,
        como: situacionDe(estado, tarea),
        turno: turnoDe.get(tarea.numero) ?? null,
        leFaltan: tarea.espera.filter((otra) => !turnoDe.has(otra)).length,
      },
    ];
  });
}

export interface LineaDibujada {
  readonly desde: number;
  readonly hasta: number;
  readonly d: string;
  /** Va de una tarea a la siguiente de la cadena más larga que queda. */
  readonly enCadena: boolean;
}

export function lineasDe(estado: Estado): readonly LineaDibujada[] {
  const sitios = sitiosDe(estado.grafo);
  const cadena = cadenaDe(estado);
  return tareasDe(estado.grafo).flatMap(({ numero, espera }) =>
    espera.flatMap((desde) => {
      const [sale, llega] = [sitios[desde - 1], sitios[numero - 1]];
      if (sale === undefined || llega === undefined) return [];
      const lugar = cadena.indexOf(desde);
      return [
        {
          desde,
          hasta: numero,
          d: lineaDe(sale, llega),
          enCadena: lugar >= 0 && cadena[lugar + 1] === numero,
        },
      ];
    }),
  );
}

/** Una columna de la regla: las tareas de un turno, por trabajador, o un hueco donde cabría otro. */
export interface Ranura {
  /** Cuánto ocupa. El último hueco de los llenos puede no ser entero. */
  readonly ancho: number;
  readonly turno: number | null;
  readonly tareas: readonly (number | null)[];
  /** Todavía se puede gastar. De los turnos sin llenar quedan, como mucho, tantos como tareas tiene la cadena. */
  readonly guardada: boolean;
}

/** Los turnos llenos en los sitios que caben en T₁/P y los que no se llenaron en los de T∞. */
export function ranurasDe(estado: Estado): {
  readonly llenas: readonly Ranura[];
  readonly sinLlenar: readonly Ranura[];
} {
  const { trabajadores } = estado;
  const { trabajo, profundidad } = cuentasDe(estado);
  const turnos = estado.turnos.map((tareas, lugar) => ({
    turno: lugar + 1,
    tareas: Array.from({ length: trabajadores }, (_, quien) => tareas[quien] ?? null),
    lleno: tareas.length === trabajadores,
  }));
  const poner = (lleno: boolean, sitio: number, guardadas = 0): readonly Ranura[] => {
    const suyos = turnos.filter((turno) => turno.lleno === lleno);
    return Array.from({ length: Math.ceil(sitio) }, (_, lugar): Ranura => ({
      ancho: Math.min(1, sitio - lugar),
      turno: suyos[lugar]?.turno ?? null,
      tareas: suyos[lugar]?.tareas ?? [],
      guardada: lugar >= suyos.length && lugar < suyos.length + guardadas,
    }));
  };
  return {
    llenas: poner(true, trabajo / trabajadores),
    sinLlenar: poner(false, profundidad, cadenaDe(estado).length),
  };
}

/** La tarea va de su sitio en el grafo a quien la hace. */
export const viajesDe = (sucesos: readonly Suceso[]): readonly Viaje[] =>
  sucesos.flatMap((suceso) =>
    suceso.tipo === 'toma'
      ? [
          {
            desde: `tarea-${suceso.tarea}`,
            hacia: `trabajador-${suceso.trabajador}`,
            que: String(suceso.tarea),
          },
        ]
      : [],
  );
