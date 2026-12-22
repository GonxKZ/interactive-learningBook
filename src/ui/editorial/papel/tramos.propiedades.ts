import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { bloquesDe, tramosDe } from './tramos.ts';

const { bloque: bloqueCualquiera } = fc.letrec<{ bloque: string; dentro: string }>((tie) => ({
  dentro: fc.oneof(
    { depthSize: 'small' },
    fc.constantFrom('hola ', 'a &lt; b ', '<br>', '<code>x</code>', '<img alt="1 > 0">', '\n'),
    tie('bloque'),
  ),
  bloque: fc
    .tuple(
      fc.constantFrom('p', 'ul', 'div', 'figure', 'ed-algo', 'pre'),
      fc.array(tie('dentro'), { maxLength: 4 }),
    )
    .map(([etiqueta, partes]) => `<${etiqueta} title="a > '<b>'">${partes.join('')}</${etiqueta}>`),
}));
const sinSitio = fc.constantFrom(
  '<style>p { color: red }</style>',
  '<script type="module" src="x"></script>',
);
const texto = fc.array(bloqueCualquiera, { maxLength: 8 });

describe('un texto cualquiera', () => {
  test.prop([texto])('sus bloques son los que se escribieron, en orden', (bloques) => {
    expect(bloquesDe(bloques.join(''))).toEqual(bloques);
  });

  test.prop([texto])('entre todos los tramos no se pierde ni se repite nada', (bloques) => {
    const tramos = tramosDe(bloques.join(''));
    expect(tramos.map(({ html }) => html).join('')).toBe(bloques.join(''));
    // Y ningún bloque queda partido entre dos.
    let quedan = bloques.join('');
    for (const { html } of tramos) {
      expect(bloquesDe(html).join('')).toBe(html);
      quedan = quedan.slice(html.length);
      expect(bloquesDe(quedan).join('')).toBe(quedan);
    }
  });

  test.prop([fc.array(fc.oneof(bloqueCualquiera, sinSitio), { maxLength: 8 })])(
    'ninguna hoja tapa solo lo que no ocupa, si hay algo más que tapar',
    (bloques) => {
      const tramos = tramosDe(bloques.join(''));
      expect(tramos.map(({ html }) => html).join('')).toBe(bloques.join(''));
      if (tramos.length > 1) expect(tramos.map(({ lineas }) => lineas)).not.toContain(0);
    },
  );
});
