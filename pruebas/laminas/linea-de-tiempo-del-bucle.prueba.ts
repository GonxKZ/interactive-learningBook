/** La lámina calcula sus seis imágenes. Aquí se comparan con las que imprimió el programa del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-linea-de-tiempo-del-bucle/lamina.ts';
import {
  AVANCE,
  CUENTAS,
  IMAGEN,
  REPOSO,
  TIC,
  estadoDelPaso,
  montaje,
} from '#contenido/laminas/lam-linea-de-tiempo-del-bucle/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-linea-de-tiempo-del-bucle/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const lineas = readFileSync('ejemplos/bucle-del-juego/lo-que-se-dibuja/resultados.json', 'utf8').split(
  String.raw`\n`,
);
const PASOS = lamina.recorridos.flatMap(({ id, pasos }) => pasos.map((_, i) => estadoDelPaso(id, i)));

const buscar = (estado: Estado, id: string): Solido & { readonly forma: 'caja' | 'cilindro' | 'esfera' } => {
  const hallado = montaje(estado).solidos.find((uno) => uno.id === id);
  if (hallado?.forma !== 'caja' && hallado?.forma !== 'esfera') throw new Error(`Falta ${id}`);
  return hallado;
};
const cintaDe = (estado: Estado): readonly { readonly mide: number; readonly z: number }[] =>
  montaje(estado).solidos.flatMap((uno) =>
    uno.id.startsWith('trozo-') && uno.forma === 'caja' ? [{ mide: uno.mide[0], z: uno.en[2] }] : [],
  );

it('dibuja la bola donde la dibuja el programa', () => {
  for (const { imagen, tic, bola } of CUENTAS) {
    const linea = `${String(imagen).padStart(4)}  ${String(tic * AVANCE).padStart(10)}  ${bola.toFixed(2).padStart(9)}`;
    expect(
      lineas.some((una) => una.startsWith(linea)),
      linea,
    ).toBe(true);
  }
});

it('la bola cae siempre un tic a la izquierda del borde de su monitor', () => {
  // Dos monitores seguidos están a una imagen de distancia.
  const unaImagen = buscar(REPOSO, 'imagen-2').en[0] - buscar(REPOSO, 'imagen-1').en[0];
  for (const { imagen } of CUENTAS.slice(1)) {
    const borde = buscar(REPOSO, `imagen-${String(imagen)}`).en[0] + unaImagen / 2;
    const atrasada = borde - buscar(REPOSO, `bola-${String(imagen)}`).en[0];
    expect((atrasada / unaImagen) * IMAGEN).toBeCloseTo(TIC, 9);
  }
});

it('la copia que se pone desde el estado previo mide lo que ha sobrado', () => {
  for (const { imagen, queda } of CUENTAS.slice(1)) {
    const copia = buscar(REPOSO, `copia-${String(imagen)}`);
    const unaImagen = buscar(REPOSO, 'imagen-2').en[0] - buscar(REPOSO, 'imagen-1').en[0];
    // El hueco entre dos tiras no pasa de un milímetro.
    expect(Math.abs((copia.mide[0] / unaImagen) * IMAGEN - queda)).toBeLessThan(0.4);
  }
});

it('la cinta ni se crea ni se pierde: la que entra acaba en una losa o sobrando', () => {
  for (const estado of [REPOSO, ...PASOS]) {
    const imagen = estado.imagen ?? CUENTAS.length;
    const trozos = cintaDe(estado);
    const [lejos, cerca] = [Math.min(...trozos.map(({ z }) => z)), Math.max(...trozos.map(({ z }) => z))];
    const suma = (z: number): number =>
      Math.round(trozos.reduce((total, uno) => total + (uno.z === z ? uno.mide + 0.08 : 0), 0) * 4);
    const { queda, habia, tic } = CUENTAS[imagen - 1] ?? { queda: 0, habia: 0, tic: 0 };
    const llega = estado.fase === 'llega';
    expect(suma(lejos), `lo que sobra en la imagen ${String(imagen)}`).toBe(llega ? habia + IMAGEN : queda);
    expect(suma(cerca), `lo gastado en la imagen ${String(imagen)}`).toBe(
      imagen * IMAGEN - (llega ? habia + IMAGEN : queda),
    );
    expect(suma(cerca) % TIC).toBe(0);
    expect(suma(cerca) / TIC).toBeLessThanOrEqual(tic);
  }
});
