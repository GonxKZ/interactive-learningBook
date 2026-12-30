import { fc, test } from '@fast-check/vitest';
import { expect, it } from 'vitest';
import { thompson } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';
import { leerExpresion } from '#dominio/instrumentos/ins-thompson-nfa-dfa/expresion.ts';
import { FICHA, LLENO, planoDe } from './plano.ts';

const automataDe = (texto: string) => {
  const leida = leerExpresion(texto);
  if ('error' in leida) throw new Error(leida.error);
  return thompson(leida.expresion);
};
const { expresion } = fc.letrec<{ expresion: string }>((tie) => ({
  expresion: fc.oneof(
    { maxDepth: 3, withCrossShrink: true },
    fc.constantFrom('a', '[a-c]', '[0-9]'),
    fc.tuple(tie('expresion'), tie('expresion')).map(([a, b]) => `${a}${b}`),
    fc.tuple(tie('expresion'), tie('expresion')).map(([a, b]) => `(${a}|${b})`),
    fc.tuple(tie('expresion'), fc.constantFrom('*', '+', '?')).map(([a, signo]) => `(${a})${signo}`),
  ),
}));

test.prop([expresion])(
  'están todos los estados y todos los pasos, una vez cada uno y sin pisarse',
  (texto) => {
    const automata = automataDe(texto);
    const { estados, caminos, ancho, alto, cajas } = planoDe(automata);
    expect(caminos.map(({ paso }) => paso).sort((a, b) => a - b)).toEqual(automata.pasos.map((_, i) => i));
    estados.forEach(({ x, y }, uno) => {
      const sitio = LLENO / 2 + (uno === automata.final ? 2 : 0);
      expect(x).toBeGreaterThanOrEqual(sitio);
      expect(x).toBeLessThanOrEqual(ancho - sitio);
      expect(y).toBeGreaterThanOrEqual(sitio);
      expect(y).toBeLessThanOrEqual(alto - sitio);
      estados.forEach((otro, cual) => {
        // Encendidos los dos, con su número, no se pisan. El final lleva además un anillo.
        const pide = LLENO + (uno === automata.final || cual === automata.final ? 1.5 : 0);
        if (cual !== uno) expect(Math.hypot(x - otro.x, y - otro.y)).toBeGreaterThanOrEqual(pide);
      });
    });
    // Las fichas de letras no se pisan entre ellas, ni con un estado.
    const fichas = caminos.flatMap(({ ficha }) => (ficha === undefined ? [] : [ficha]));
    fichas.forEach((una, i) => {
      for (const { x, y } of estados)
        expect(
          x + LLENO / 2 <= una.x + 0.01 ||
            x - LLENO / 2 >= una.x + una.ancho - 0.01 ||
            Math.abs(y - una.y - FICHA / 2) >= FICHA / 2 + LLENO / 2,
        ).toBe(true);
      fichas.slice(i + 1).forEach((otra) => {
        const separadas =
          una.x + una.ancho <= otra.x || otra.x + otra.ancho <= una.x || Math.abs(una.y - otra.y) >= 24;
        expect(separadas).toBe(true);
      });
    });
    // Un trozo está dentro del que lo usa.
    automata.trozos.forEach(({ dentro }, lugar) => {
      const fuera = cajas[lugar];
      for (const otro of dentro) {
        const suya = cajas[otro];
        if (fuera === undefined || suya === undefined) throw new Error('sin caja');
        expect(suya.x).toBeGreaterThanOrEqual(fuera.x - 0.01);
        expect(suya.x + suya.ancho).toBeLessThanOrEqual(fuera.x + fuera.ancho + 0.01);
        expect(suya.y + suya.alto).toBeLessThanOrEqual(fuera.y + fuera.alto + 0.01);
      }
    });
  },
);

// Un teléfono de 360 px le deja 278 al dibujo, y los números de los estados piden un píxel por unidad.
it.each(['0|[1-9](_?[0-9])*', '(a|b)*a(a|b)'])('el de `%s` cabe entero en un teléfono', (texto) => {
  const { ancho, alto } = planoDe(automataDe(texto));
  expect(ancho).toBeLessThanOrEqual(278);
  expect(alto).toBeLessThanOrEqual(110);
});

it('solo llevan punta los caminos que rodean, y el que vuelve la lleva hacia atrás', () => {
  const automata = automataDe('(a|b)*');
  const puntas = planoDe(automata).caminos.flatMap(({ paso, punta }) => {
    const suyo = automata.pasos[paso];
    return punta === undefined || suyo === undefined ? [] : [[suyo.de, suyo.a, /l(-?)5 3/u.exec(punta)?.[1]]];
  });
  expect(puntas).toEqual([
    [4, 3, '-'],
    [1, 2, ''],
  ]);
});
