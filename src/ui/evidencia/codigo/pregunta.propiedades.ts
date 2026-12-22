import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { preguntasPendientes } from './pregunta.ts';

const ejemplo = fc.constantFrom('cap/uno', 'cap/dos', 'cap/tres');
const pieza = fc.oneof(
  fc.record({ que: fc.constant<'pregunta'>('pregunta'), ejemplo, nombrada: fc.boolean() }),
  fc.record({ que: fc.constant<'salida'>('salida'), ejemplo }),
  fc.record({ que: fc.constant<'prosa'>('prosa'), ejemplo }),
);
type Pieza = typeof pieza extends fc.Arbitrary<infer T> ? T : never;

function escribir(una: Pieza): string {
  const salida = `<Salida ejemplo="${una.ejemplo}" paso="p" />`;
  if (una.que === 'salida') return salida;
  if (una.que === 'prosa') return `El programa de ${una.ejemplo} compara a < b y b > a.`;
  return una.nombrada
    ? `<Predice id="q" pregunta="¿Qué?" ejemplo="${una.ejemplo}" paso="p">\n</Predice>`
    : `<Predice id="q" pregunta="¿Qué?">\n<Respuesta>\n${salida}\n</Respuesta>\n</Predice>`;
}

describe('un listado en cualquier sitio de un capítulo', () => {
  test.prop([fc.array(pieza, { maxLength: 8 }), fc.array(pieza, { maxLength: 8 }), ejemplo])(
    'tiene pendientes justo las preguntas sobre su ejemplo que vienen detrás',
    (antes, despues, suyo) => {
      const texto = [
        ...antes.map(escribir),
        `<Codigo ejemplo="${suyo}" archivo="a.c" />`,
        ...despues.map(escribir),
      ].join('\n\n');
      const esperadas = despues.filter(({ que, ejemplo: de }) => que === 'pregunta' && de === suyo);
      expect(preguntasPendientes(texto, { ejemplo: suyo, archivo: 'a.c' })).toEqual(
        esperadas.map(() => ({ pasos: ['p'] })),
      );
    },
  );
});
