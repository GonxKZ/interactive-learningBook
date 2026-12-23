import { describe, expect, it } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { indexarArbol } from '../arbol.ts';
import { escribirCorto, sinPasar, valoresPorRenglon } from './al-margen.ts';
import { seguirPrincipal } from './seguir.ts';

const FUENTE = `estructura Par { a: Ent, b: Ent }
fn mayor(p: Par) -> Ent {
  si p.a > p.b { devuelve p.a; }
  devuelve p.b;
}
fn principal() {
  var suma = 0;
  para i en 0..3 {
    suma = suma + mayor(Par { a: i, b: 1 });
  }
  si suma > 100 { escribe("mucho"); } sino { escribe(texto(suma)); }
  sea lejos = 1.0 / 3.0;
}`;
const comprobado = comprobar(FUENTE);
const arbol = indexarArbol(comprobado.programa);
const visto = seguirPrincipal(comprobado);

describe('lo que se escribe al margen', () => {
  it('es lo último que se ha guardado, decidido, devuelto o escrito en cada renglón', () => {
    const margen = Array.from(
      valoresPorRenglon(arbol, visto),
      ([renglon, valores]) => `${renglon}: ${valores.map(({ valor }) => escribirCorto(valor)).join(', ')}`,
    );
    expect(margen).toEqual(['3: cierto, 2', '4: 1', '7: 0', '9: 4, 2, 1', '11: falso, "4"', '12: 0.33333']);
  });

  it('señala lo que no se ha ejecutado', () => {
    const marcas = sinPasar(arbol, visto);
    expect(marcas.map(({ desde, hasta }) => FUENTE.slice(desde, hasta))).toEqual(['{ escribe("mucho"); }']);
  });

  it('cabe en pocas letras', () => {
    const cortos = [null, 7n, true, false, 0.1, 1234567.8, NaN, Infinity, -Infinity, 'hola', 'a\nb'].map(
      escribirCorto,
    );
    expect(cortos).toEqual([
      ...['nada', '7', 'cierto', 'falso', '0.1', '1234600', 'nan', 'inf', '-inf', '"hola"', '"a↵b"'],
    ]);
    expect(escribirCorto('a'.repeat(14))).toBe(`"${'a'.repeat(14)}"`);
    expect(escribirCorto('a'.repeat(15))).toBe(`"${'a'.repeat(13)}…"`);
    expect(escribirCorto({ clase: 'estructura', numero: 0, nombre: 'Par', campos: [1n, 2n] })).toBe('Par');
    expect(escribirCorto({ clase: 'nativa', nombre: 'raiz' })).toBe('fn');
  });
});
