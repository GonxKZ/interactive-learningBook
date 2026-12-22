import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { repartir } from './simbolos.ts';
import { tender } from './tira.ts';

/** Una línea partida en colores por cualquier sitio y unos trozos cualesquiera dentro de ella. */
const linea = fc
  .array(fc.string({ minLength: 1, maxLength: 6 }), { minLength: 1, maxLength: 6 })
  .chain((textos) => {
    const texto = textos.join('');
    const lugar = fc.nat({ max: texto.length });
    return fc.record({
      trozos: fc.constant(textos.map((uno) => ({ texto: uno, clase: null }))),
      simbolos: fc.array(
        fc
          .tuple(lugar, lugar)
          .filter(([uno, otro]) => uno !== otro)
          .map(([uno, otro]) => {
            const [desde, hasta] = [Math.min(uno, otro), Math.max(uno, otro)];
            return { linea: 1, desde, hasta, texto: texto.slice(desde, hasta) };
          }),
        { maxLength: 5 },
      ),
    });
  });

test.prop([linea])('partir una línea no pierde ni cambia una letra', ({ trozos, simbolos }) => {
  const texto = trozos.map((trozo) => trozo.texto).join('');
  const partida = repartir({ numero: 1, texto }, trozos, simbolos);
  expect(partida.map((trozo) => trozo.texto).join('')).toBe(texto);
});

test.prop([linea])('cada letra lleva el trozo más corto de los que la contienen', ({ trozos, simbolos }) => {
  const texto = trozos.map((trozo) => trozo.texto).join('');
  const deCadaLetra = repartir({ numero: 1, texto }, trozos, simbolos).flatMap((trozo) =>
    Array.from({ length: trozo.texto.length }, () => trozo.simbolo),
  );
  for (const [posicion, simbolo] of deCadaLetra.entries()) {
    const dentro = simbolos.filter(({ desde, hasta }) => posicion >= desde && posicion < hasta);
    const menor = Math.min(...dentro.map(({ desde, hasta }) => hasta - desde));
    const suyo = simbolo === null ? undefined : simbolos[simbolo];
    expect(suyo === undefined ? Infinity : suyo.hasta - suyo.desde).toBe(menor);
  }
});

test.prop([
  fc.array(fc.record({ encendidos: fc.nat({ max: 7 }), quedan: fc.nat({ max: 3 }) }), { maxLength: 8 }),
])('el hilo acaba una sola vez, y detrás de su final no hay nada encendido', (capas) => {
  const renglones = tender(capas).flatMap((capa) => [
    capa.lengueta,
    ...capa.renglones,
    ...(capa.pie === null ? [] : [capa.pie]),
  ]);
  const hilos = renglones.map(({ hilo }) => hilo);
  const alguna = capas.some(({ encendidos }) => encendidos > 0);
  expect(hilos.filter((hilo) => hilo === 'acaba')).toHaveLength(alguna ? 1 : 0);
  expect(new Set(hilos.slice(hilos.indexOf('acaba') + 1))).toEqual(
    new Set(hilos.slice(hilos.indexOf('acaba') + 1).map(() => 'nada')),
  );
});
