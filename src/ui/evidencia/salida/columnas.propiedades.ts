/** Con salidas al azar: no se pierde ni una letra y, junta o sin juntar, cada columna sigue debajo de la misma. */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import type { LineaDeDiagnostico } from './diagnosticos.ts';
import { piezasDe, tablaDe } from './columnas.ts';
import type { Hueco } from './columnas.ts';
import { tablaDeSalida, vistaDe } from './html.ts';

const celda = fc.stringMatching(/^[a-z0-9.,<>&"%áñ—]{0,12}$/u);
const blanco = fc.constantFrom(' ', '  ', '   ', '         ', '\t', ' \t', '\t\t');
const linea = fc
  .tuple(fc.constantFrom('', ' ', '    ', '\t'), fc.array(fc.tuple(celda, blanco), { maxLength: 6 }))
  .map(([sangria, partes]) => sangria + partes.map(([texto, hueco]) => texto + hueco).join(''));
/** Filas alineadas de verdad: cada celda, rellena hasta el ancho de su columna. */
const alineadas = fc
  .record({
    anchos: fc.array(fc.integer({ min: 3, max: 20 }), { minLength: 2, maxLength: 6 }),
    filas: fc.array(fc.array(celda, { minLength: 6, maxLength: 6 }), { minLength: 2, maxLength: 8 }),
    derecha: fc.boolean(),
  })
  .map(({ anchos, filas, derecha }) =>
    filas.map((fila) =>
      anchos
        .map((ancho, i) => (derecha ? (fila[i] ?? '').padStart(ancho) : (fila[i] ?? '').padEnd(ancho)))
        .join('  '),
    ),
  );
const lineas = fc.oneof(
  alineadas,
  fc.array(linea, { maxLength: 12 }),
  fc.tuple(linea, alineadas).map(([una, tabla]) => [una, ...tabla]),
);

const enTexto = (texto: string): LineaDeDiagnostico => ({
  texto,
  clase: 'texto',
  ubicacion: null,
  propia: false,
});
const sinEtiquetas = (html: string): string =>
  html
    .replace(/<[^>]*>/gu, '')
    .replace(
      /&(lt|gt|quot|#39|amp);/gu,
      (_, cual: string) => ({ lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' })[cual] ?? '',
    );

/** En qué columna se ve cada letra, con los huecos juntos del todo (0), a medias o como estaban (1). */
function columnas(texto: string, huecos: readonly Hueco[], abiertos: number): ReadonlyMap<number, number> {
  const vistas = new Map<number, number>();
  let [deVerdad, aLaVista] = [0, 0];
  for (const pieza of piezasDe(texto, huecos)) {
    if (pieza.clase === 'blanco') {
      deVerdad += pieza.fijas + pieza.sobran;
      aLaVista += pieza.fijas + pieza.sobran * abiertos;
      continue;
    }
    for (const letra of pieza.texto) {
      if (letra !== ' ') vistas.set(deVerdad, aLaVista);
      deVerdad += 1;
      aLaVista += 1;
    }
  }
  return vistas;
}

test.prop([lineas])('lo que hay en la página, sin etiquetas, es lo que escribió el programa', (escritas) => {
  const diagnosticos = escritas.map(enTexto);
  const { html } = vistaDe(diagnosticos, tablaDeSalida(diagnosticos), () => null, { hoja: 'entera' });
  expect(sinEtiquetas(html)).toBe(escritas.map((texto) => `${texto}\n`).join(''));
});

test.prop([lineas, fc.constantFrom(0, 0.35, 1)])(
  'lo que estaba en la misma columna se queda en la misma, y nada pasa delante de nada',
  (escritas, abiertos) => {
    const tabla = tablaDe(escritas);
    if (tabla === null) return;
    const sitios = new Map<number, number>();
    for (const numero of tabla.seJuntan) {
      for (const [antes, ahora] of columnas(escritas[numero] ?? '', tabla.huecos, abiertos)) {
        expect(ahora).toBeCloseTo(sitios.get(antes) ?? ahora, 6);
        sitios.set(antes, ahora);
      }
    }
    const enOrden = [...sitios].sort(([a], [b]) => a - b).map(([, ahora]) => ahora);
    for (const [i, ahora] of enOrden.entries())
      if (i > 0) expect(ahora - (enOrden[i - 1] ?? 0)).toBeGreaterThan(0.999);
  },
);

test.prop([lineas])(
  'junta mide lo que se dice, y por donde se dobla no se corta casi ninguna fila',
  (escritas) => {
    const tabla = tablaDe(escritas);
    if (tabla === null) return;
    const letras = [...tabla.filas].flatMap((numero) => [
      ...columnas(escritas[numero] ?? '', tabla.huecos, 0).values(),
    ]);
    expect(Math.max(...letras) + 1).toBe(tabla.letras);
    for (const doblez of tabla.dobleces) {
      expect(doblez).toBeLessThan(tabla.letras);
      const cortadas = letras.filter((columna) => columna === doblez - 1).length;
      expect(cortadas).toBeLessThanOrEqual(0.15 * tabla.filas.size);
    }
  },
);
