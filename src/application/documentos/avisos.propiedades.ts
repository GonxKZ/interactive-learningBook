import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { sinAvisos } from './avisos.ts';

const ESPACIO = fc.constantFrom(' ', '\n', '\t', '  ', ' / ');
const nombre = fc.constantFrom('rel', 'REL', 'src', 'srcdoc', 'href', 'title', 'data-rel', 'relx', 'x-src');
/** Lo que va detrás del nombre: nada, o un valor con unas comillas, con otras o sin ellas. */
const valor = fc.oneof(
  fc.constant(''),
  fc.string({ unit: fc.constantFrom('a', '>', ' ', "'", '=', '<', 'r', 'e', 'l') }).map((v) => `="${v}"`),
  fc.string({ unit: fc.constantFrom('a', '>', ' ', '"', '=', '<', 's', 'r', 'c') }).map((v) => `= '${v}'`),
  fc.string({ unit: fc.constantFrom('a', '/', '=', '<', 'r', 'e', 'l'), minLength: 1 }).map((v) => `=a${v}`),
);
const etiqueta = fc.record({
  cual: fc.constantFrom('link', 'LINK', 'iframe', 'frame', 'p', 'linker', 'img'),
  atributos: fc.array(fc.tuple(ESPACIO, nombre, valor), { maxLength: 6 }),
});

const APAGA: Readonly<Record<string, RegExp>> = {
  link: /^rel$/iu,
  iframe: /^src(?:doc)?$/iu,
  frame: /^src(?:doc)?$/iu,
};

describe('cualquier página', () => {
  test.prop([fc.array(etiqueta, { maxLength: 5 })])(
    'solo cambia la primera letra de los atributos que la ponen en marcha',
    (etiquetas) => {
      const escribir = (servida: boolean): string =>
        etiquetas
          .map(({ cual, atributos }) => {
            const escritos = atributos.map(([hueco, suyo, resto]) => {
              const apagado = servida && APAGA[cual.toLowerCase()]?.test(suyo) === true;
              return `${hueco}${apagado ? `_${suyo.slice(1)}` : suyo}${resto}`;
            });
            return `<${cual}${escritos.join('')} >`;
          })
          .join('texto');
      expect(sinAvisos(escribir(false))).toBe(escribir(true));
    },
  );

  test.prop([
    fc.string({
      unit: fc.constantFrom('<link', '<iframe', ' ', 'rel', 'src', '=', '"', "'", '>', '/', 'a', '\n'),
    }),
  ])('escrita de cualquier manera, mide lo mismo y servirla dos veces es servirla una', (pagina) => {
    const servida = sinAvisos(pagina);
    expect(servida).toHaveLength(pagina.length);
    expect(sinAvisos(servida)).toBe(servida);
  });
});
