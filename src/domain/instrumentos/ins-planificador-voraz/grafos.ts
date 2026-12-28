/**
 * Los grafos de tareas de `ins-planificador-voraz`. Cada tarea dura un turno y dice a cuáles espera. Se numeran
 * desde 1 y ninguna espera a otra de número mayor, así que leerlas en orden es ya un orden válido.
 */

export interface Tarea {
  readonly numero: number;
  /** Las que tienen que estar hechas antes de empezar esta. */
  readonly espera: readonly number[];
  /** Qué hace, para su ficha. */
  readonly que: string;
}

export const NOMBRES_DE_GRAFO = ['ordenar-cuatro', 'fila-y-sueltas', 'tres-filas', 'bucle'] as const;
export type NombreDeGrafo = (typeof NOMBRES_DE_GRAFO)[number];

/** Una mezcla es una fila de pasos. El primero espera a que estén ordenadas sus dos mitades. */
function ordenar(cuantos: number): readonly Tarea[] {
  const tareas: Tarea[] = [];
  // La última tarea de cada trozo que ya está en orden.
  let acaban = Array.from({ length: cuantos }, (_, lugar) => {
    tareas.push({
      numero: lugar + 1,
      espera: [],
      que: `Coge el número ${lugar + 1} de los que hay que ordenar.`,
    });
    return lugar + 1;
  });
  for (let largo = 2; largo <= cuantos; largo *= 2) {
    const mitades = acaban;
    acaban = Array.from({ length: cuantos / largo }, (_, cual) => {
      let antes = mitades.slice(cual * 2, cual * 2 + 2);
      for (let paso = 1; paso <= largo; paso += 1) {
        const numero = tareas.length + 1;
        tareas.push({
          numero,
          espera: antes,
          que: `Paso ${paso} de ${largo} de mezclar dos trozos de ${largo / 2}.`,
        });
        antes = [numero];
      }
      return tareas.length;
    });
  }
  return tareas;
}

function filaYSueltas(): readonly Tarea[] {
  const sueltas = [1, 2, 3, 4].map((numero): Tarea => ({
    numero,
    espera: [],
    que: 'Ni espera a nadie ni la espera nadie.',
  }));
  const fila = [5, 6, 7, 8].map((numero): Tarea => ({
    numero,
    espera: numero === 5 ? [] : [numero - 1],
    que: numero === 8 ? 'La última de la fila.' : 'Es de la fila, y detrás va otra.',
  }));
  return [...sueltas, ...fila];
}

/** Tres filas de cuatro que no se esperan entre sí. */
const tresFilas = (): readonly Tarea[] =>
  Array.from({ length: 12 }, (_, lugar): Tarea => {
    const numero = lugar + 1;
    return {
      numero,
      espera: numero <= 3 ? [] : [numero - 3],
      que: `Es de la fila ${(lugar % 3) + 1}, que no tiene nada que ver con las otras dos.`,
    };
  });

const PARTIR = 3;
const VUELTAS = 4;
const TROZOS = 3;

/** Un bucle de cuatro vueltas que se parte por la mitad hasta que queda una, y luego se junta. */
function bucle(): readonly Tarea[] {
  const partir = Array.from({ length: PARTIR }, (_, lugar): Tarea => ({
    numero: lugar + 1,
    espera: lugar === 0 ? [] : [1],
    que: lugar === 0 ? 'Parte en dos el bucle entero.' : 'Parte en dos un trozo de 2 vueltas.',
  }));
  const vueltas = Array.from({ length: VUELTAS * TROZOS }, (_, lugar): Tarea => {
    const cual = lugar % VUELTAS;
    const trozo = Math.floor(lugar / VUELTAS);
    const numero = PARTIR + lugar + 1;
    return {
      numero,
      espera: [trozo === 0 ? 2 + Math.floor(cual / 2) : numero - VUELTAS],
      que: `Paso ${trozo + 1} de ${TROZOS} de la vuelta ${cual + 1}.`,
    };
  });
  const juntar = [
    [12, 13],
    [14, 15],
    [16, 17],
  ].map((espera, lugar): Tarea => ({
    numero: PARTIR + VUELTAS * TROZOS + lugar + 1,
    espera,
    que: 'Espera a que acaben las dos mitades.',
  }));
  return [...partir, ...vueltas, ...juntar];
}

const GRAFOS: Readonly<Record<NombreDeGrafo, readonly Tarea[]>> = {
  'ordenar-cuatro': ordenar(4),
  'fila-y-sueltas': filaYSueltas(),
  'tres-filas': tresFilas(),
  bucle: bucle(),
};

export const tareasDe = (grafo: NombreDeGrafo): readonly Tarea[] => GRAFOS[grafo];

/**
 * Para cada tarea, cuántas tiene la cadena más larga que empieza en ella, contando solo las que cumplen `quedan`.
 * Como ninguna espera a una de número mayor, basta una pasada de la última a la primera.
 */
export function cadenasDesde(
  tareas: readonly Tarea[],
  quedan: (numero: number) => boolean = () => true,
): ReadonlyMap<number, number> {
  const largo = new Map<number, number>();
  for (const { numero, espera } of tareas.toReversed()) {
    if (!quedan(numero)) continue;
    const suya = (largo.get(numero) ?? 0) + 1;
    largo.set(numero, suya);
    for (const otra of espera) largo.set(otra, Math.max(largo.get(otra) ?? 0, suya));
  }
  return new Map([...largo].filter(([numero]) => quedan(numero)));
}

/** La cadena más larga de las que quedan, de principio a fin. */
export function cadenaMasLarga(
  tareas: readonly Tarea[],
  quedan: (numero: number) => boolean = () => true,
): readonly number[] {
  const largo = cadenasDesde(tareas, quedan);
  const cadena: number[] = [];
  let candidatas = tareas.filter(({ numero }) => largo.has(numero));
  while (candidatas.length > 0) {
    const [primera, ...resto] = candidatas;
    if (primera === undefined) break;
    const mejor = resto.reduce(
      (una, otra) => ((largo.get(otra.numero) ?? 0) > (largo.get(una.numero) ?? 0) ? otra : una),
      primera,
    );
    cadena.push(mejor.numero);
    candidatas = tareas.filter(({ numero, espera }) => largo.has(numero) && espera.includes(mejor.numero));
  }
  return cadena;
}

/** T₁ y T∞. */
export const medidasDe = (
  tareas: readonly Tarea[],
): { readonly trabajo: number; readonly profundidad: number } => ({
  trabajo: tareas.length,
  profundidad: cadenaMasLarga(tareas).length,
});
