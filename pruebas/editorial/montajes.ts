/** Lo que cumple el montaje de cualquier lámina, para comprobarlo en cada uno de sus estados. */
import { expect } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { cuaternion, girar, suma } from '#dominio/montaje/algebra.ts';
import { anchoDeLetra, camaraDe, PROPORCION, proyectar } from '#dominio/montaje/camara.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const SIN_GIRO: V3 = [0, 0, 0];

/** Las esquinas de un sólido, ya en su sitio. */
export function esquinas(solido: Solido): readonly V3[] {
  const { en, giro = SIN_GIRO } = solido;
  if (solido.forma === 'hilo') return [en, solido.hasta];
  const suyas: readonly V3[] =
    solido.forma === 'hoja'
      ? solido.hoja.contorno.map(([x, z]): V3 => [x, 0, z])
      : solido.forma === 'nube'
        ? [SIN_GIRO]
        : [-0.5, 0.5].flatMap((x) =>
            [0, 1].flatMap((y) =>
              [-0.5, 0.5].map((z): V3 => [x * solido.mide[0], y * solido.mide[1], z * solido.mide[2]]),
            ),
          );
  const vuelta = cuaternion(giro);
  return suyas.map((esquina) => suma(en, girar(esquina, vuelta)));
}

/** Cada pieza tiene su sólido, ningún sólido es de una pieza que no existe y no hay dos con el mismo nombre. */
export function correspondeALaLamina(
  { solidos }: Montaje,
  { piezas }: Lamina,
  sinDibujar: readonly string[] = [],
) {
  const ids = solidos.map(({ id }) => id);
  expect(new Set(ids).size, 'hay dos sólidos con el mismo nombre').toBe(ids.length);
  const dibujadas = new Set(solidos.flatMap(({ pieza }) => pieza ?? []));
  expect([...dibujadas].toSorted()).toEqual(
    piezas
      .map(({ id }) => id)
      .filter((id) => !sinDibujar.includes(id))
      .toSorted(),
  );
}

/** Impreso en la página no se corta por ningún borde, en el marco más estrecho en el que la cámara no se abre. */
export function cabeEnSuDibujo({ solidos, pose }: Montaje) {
  const camara = camaraDe(pose, { ancho: PROPORCION * 720, alto: 720 });
  for (const solido of solidos) {
    for (const esquina of esquinas(solido)) {
      const { x, y } = proyectar(camara, esquina);
      expect(Math.min(x, y), `${solido.id} se sale por arriba o por la izquierda`).toBeGreaterThan(0);
      expect(Math.max(x, y), `${solido.id} se sale por abajo o por la derecha`).toBeLessThan(1);
    }
  }
}

/** Ningún letrero es más largo que el papel en el que está impreso. */
export function losTextosCaben({ solidos }: Montaje) {
  for (const solido of solidos) {
    const [impresos, bordes] =
      solido.forma === 'hoja'
        ? [solido.hoja.impresos, solido.hoja.contorno.map(([x]) => x)]
        : solido.forma === 'caja'
          ? [solido.impresos, [-solido.mide[0] / 2, solido.mide[0] / 2]]
          : [];
    for (const { texto, en, cuerpo } of impresos ?? []) {
      const medio = anchoDeLetra(texto, cuerpo) / 2;
      expect(en[0] - medio, `«${texto}» se sale por la izquierda`).toBeGreaterThanOrEqual(
        Math.min(...(bordes ?? [])),
      );
      expect(en[0] + medio, `«${texto}» se sale por la derecha`).toBeLessThanOrEqual(
        Math.max(...(bordes ?? [])),
      );
    }
  }
}

/** Las piezas que tienen algo encendido, desde cierta luz. */
export const encendidas = ({ solidos }: Montaje, desde = 1): readonly string[] =>
  [
    ...new Set(solidos.flatMap(({ pieza, luz = 0 }) => (pieza !== undefined && luz >= desde ? [pieza] : []))),
  ].toSorted();
