/**
 * Cómo viajan las peticiones hasta la L2, y cuántas veces salió lo raro en la tarjeta del libro.
 *
 * El viaje es la explicación que da el capítulo. Un hilo manda una petición y, sin esperar a que llegue, manda la siguiente.
 * Van a líneas distintas y la segunda puede llegar antes. A la misma línea llegan como salieron. Con una valla de GPU, la
 * segunda no sale hasta que la primera ha llegado. La de bloque no la detiene, porque lo raro sigue saliendo.
 */
import { accesosDe, conValla, llegaAlOtro, PRUEBAS } from './reglas.ts';
import type { Hilo, IdAcceso, IdPrueba, Leido, Puesto, Valla } from './reglas.ts';

/** Las parejas que lanzó cada prueba: 65 536 hilos y mil vueltas. */
export const VECES = 65_536_000;
/** Lo que imprimió `tornasol.cu` en una RTX 4070 de portátil. */
export const MEDIDAS: Readonly<Record<IdPrueba, Readonly<Record<Valla, number>>>> = {
  aviso: { ninguna: 373, bloque: 51, gpu: 0, 'gpu-sc': 0 },
  cruce: { ninguna: 1418, bloque: 711, gpu: 0, 'gpu-sc': 0 },
  adelanto: { ninguna: 1141, bloque: 279, gpu: 0, 'gpu-sc': 0 },
  'dos-veces': { ninguna: 0, bloque: 0, gpu: 0, 'gpu-sc': 0 },
};

/** Las que han llegado a la L2, por orden. */
export type Llegadas = readonly IdAcceso[];

/** Lo que no deja llegar todavía a una petición: la valla que tiene delante, o la petición anterior. */
export function quienLaRetiene(
  prueba: IdPrueba,
  valla: Valla,
  llegadas: Llegadas,
  { id, hilo, acceso }: Puesto,
): 'valla' | 'delante' | null {
  const [primera] = PRUEBAS[prueba].hilos[hilo];
  if (id === `${hilo}/primera` || primera === undefined || llegadas.includes(`${hilo}/primera`)) return null;
  if (llegaAlOtro(valla) && conValla(prueba, valla).includes(hilo)) return 'valla';
  return primera.en === acceso.en ? 'delante' : null;
}

/** Las que pueden ser la siguiente en llegar. */
export const enCamino = (prueba: IdPrueba, valla: Valla, llegadas: Llegadas): readonly IdAcceso[] =>
  accesosDe(prueba)
    .filter((uno) => !llegadas.includes(uno.id) && quienLaRetiene(prueba, valla, llegadas, uno) === null)
    .map(({ id }) => id);

/** Lo que ha visto cada lectura que ya ha llegado. */
export function loQueHaVisto(prueba: IdPrueba, llegadas: Llegadas): Leido {
  const accesos = accesosDe(prueba);
  const lecturas = accesos.filter(({ id, acceso }) => acceso.clase === 'lee' && llegadas.includes(id));
  return Object.fromEntries(
    lecturas.map(({ id, acceso }) => {
      const escritura = accesos.find((uno) => uno.acceso.clase === 'escribe' && uno.acceso.en === acceso.en);
      const estaba =
        escritura !== undefined && llegadas.slice(0, llegadas.indexOf(id)).includes(escritura.id);
      return [id, estaba ? 'nuevo' : 'viejo'];
    }),
  );
}

/** El hilo cuya valla se cumple primero: el primero al que le ha llegado lo que tenía delante. */
export const quienPasaAntes = (prueba: IdPrueba, llegadas: Llegadas): Hilo | null =>
  accesosDe(prueba).find(({ id }) => id === llegadas.find((una) => una.endsWith('/primera')))?.hilo ?? null;

/** Si cada lectura ha visto justo lo que hace falta para que sea lo raro. */
export function saleLoRaro(prueba: IdPrueba, llegadas: Llegadas): boolean {
  const visto = loQueHaVisto(prueba, llegadas);
  return accesosDe(prueba).every(({ id }) => visto[id] === PRUEBAS[prueba].raro[id]);
}

/** Todos los órdenes en que pueden llegar a partir de ahí. */
export function historias(prueba: IdPrueba, valla: Valla, desde: Llegadas = []): readonly Llegadas[] {
  const siguientes = enCamino(prueba, valla, desde);
  return siguientes.length === 0
    ? [desde]
    : siguientes.flatMap((id) => historias(prueba, valla, [...desde, id]));
}

/**
 * Cómo acaba si se busca lo raro. Si ya no puede salir, llegan todas las de `uno` y después las de `otro`: así el segundo ve
 * lo que ha hecho el primero, y se ven los enlaces.
 */
export function buscandoLoRaro(prueba: IdPrueba, valla: Valla, desde: Llegadas = []): Llegadas {
  const posibles = historias(prueba, valla, desde);
  return posibles.find((llegadas) => saleLoRaro(prueba, llegadas)) ?? posibles[0] ?? desde;
}
