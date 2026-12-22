import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { partirFinal, pegarLlamadas } from './rematar.ts';

const pieza = fc.oneof(
  fc.stringMatching(/^[a-zñ ,.\n]{0,10}$/u).map((texto) => ({ llamada: false, texto })),
  fc
    .integer({ min: 1, max: 9 })
    .map((n) => ({ llamada: true, texto: `<a class="ed-f" href="/b/${n}/"><sup>${n}</sup></a>` })),
);

const sinComas = (html: string) => html.replaceAll('<span class="ed-f-coma" aria-hidden="true">,</span>', '');
const sinEspaciosAntes = (html: string) => html.replace(/\s+(?=<a class="ed-f")/gu, '');

describe('pegar las llamadas', () => {
  it('solo quita espacios delante de una llamada y solo añade comas entre dos seguidas', () => {
    fc.assert(
      fc.property(fc.array(pieza, { maxLength: 20 }), (piezas) => {
        const html = piezas.map(({ texto }) => texto).join('');
        const pegado = pegarLlamadas(html);
        // Cambia el orden dentro de cada grupo; el texto y las llamadas son los mismos.
        const letras = (texto: string): string => Array.from(texto).toSorted().join('');
        expect(letras(sinComas(pegado))).toBe(letras(sinEspaciosAntes(html)));
        const numeros = [
          ...pegado.matchAll(
            /<sup>(\d)<\/sup><\/a>(?=<span class="ed-f-coma"[^>]*>,<\/span><a[^>]*><sup>(\d))/gu,
          ),
        ];
        for (const [, uno, otro] of numeros) expect(Number(uno)).toBeLessThanOrEqual(Number(otro));
        const comas = pegado.split('<span class="ed-f-coma"').length - 1;
        const seguidas = sinEspaciosAntes(html).split('</a><a class="ed-f"').length - 1;
        expect(comas).toBe(seguidas);
      }),
    );
  });

  it('aplicarlo dos veces es como aplicarlo una', () => {
    fc.assert(
      fc.property(fc.array(pieza, { maxLength: 20 }), (piezas) => {
        const una = pegarLlamadas(piezas.map(({ texto }) => texto).join(''));
        expect(pegarLlamadas(una)).toBe(una);
      }),
    );
  });
});

const trozo = fc.oneof(
  fc.stringMatching(/^[a-zñ .]{0,8}$/u),
  fc.stringMatching(/^[a-z ]{0,8}$/u).map((texto) => `<em>${texto}</em>`),
  fc.stringMatching(/^[a-z]{0,6}$/u).map((texto) => `<code class="x y">${texto}</code>`),
  fc.constant('<br>'),
);

describe('partir la última palabra', () => {
  it('no pierde nada, no corta dentro de un elemento y deja el final sin espacios de fuera', () => {
    fc.assert(
      fc.property(fc.array(trozo, { maxLength: 12 }), (trozos) => {
        const html = trozos.join('');
        const partes = partirFinal(html);
        if (partes === null) return;
        expect(partes.cuerpo + partes.final).toBe(html.trimEnd());
        expect(partes.cuerpo === '' || /\s$/u.test(partes.cuerpo)).toBe(true);
        const fuera = partes.final.replace(/<(em|code)[^>]*>[^<]*<\/\1>/gu, 'x');
        expect(fuera).not.toMatch(/\s|<\/?(em|code)/u);
      }),
    );
  });
});
