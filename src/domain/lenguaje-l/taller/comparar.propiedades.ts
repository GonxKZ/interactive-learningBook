import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { analizar } from '../analisis.ts';
import { comparar, diferencias } from './comparar.ts';
import { ponerEnHojas, type ProgramaEnHojas } from './hojas.ts';
import { HOJAS, type NombreDeHoja } from './nombres-de-hojas.ts';

const lista = fc.array(fc.constantFrom('a', 'b', 'c', 'd'), { maxLength: 9 });

/** La cuenta a lo bruto: el trozo común más largo, probando todas las maneras de quitar líneas. */
function comunes(antes: readonly string[], ahora: readonly string[]): number {
  const [primera, ...resto] = antes;
  if (primera === undefined) return 0;
  const lugar = ahora.indexOf(primera);
  const sinElla = comunes(resto, ahora);
  return lugar === -1 ? sinElla : Math.max(sinElla, 1 + comunes(resto, ahora.slice(lugar + 1)));
}

describe('comparar dos listas de líneas', () => {
  test.prop([lista, lista])(
    'quitando las nuevas queda, en el mismo orden, lo que ya estaba',
    (antes, ahora) => {
      const { nuevas, quitadas } = diferencias(antes, ahora);
      const siguen = ahora.filter((_, lugar) => !nuevas.includes(lugar));
      expect(siguen).toHaveLength(antes.length - quitadas);
      let desde = 0;
      for (const linea of siguen) {
        desde = antes.indexOf(linea, desde) + 1;
        expect(desde).toBeGreaterThan(0);
      }
    },
  );

  test.prop([lista, lista])('no marca ni una de más', (antes, ahora) => {
    const { nuevas, quitadas } = diferencias(antes, ahora);
    expect(ahora.length - nuevas.length).toBe(comunes(antes, ahora));
    expect(antes.length - quitadas).toBe(comunes(antes, ahora));
  });

  test.prop([lista])('de una lista a ella misma no cambia nada', (una) => {
    expect(diferencias(una, una)).toEqual({ nuevas: [], quitadas: 0 });
  });
});

function enHojas(fuente: string): ProgramaEnHojas {
  const { texto, comprobado, fichas } = analizar(fuente);
  if (comprobado === null) throw new TypeError('El programa tenía que estar bien escrito');
  return ponerEnHojas(texto, comprobado, fichas);
}

describe('comparar dos programas', () => {
  const FUENTE = `regla cae(p: Particula, dt: Num) -> Particula { devuelve p con { vy: p.vx }; }
fn mayor(a: Ent, b: Ent) -> Ent {
    si a > b { devuelve a; }
    devuelve b * 2;
}
fn otra(a: Ent) -> Ent { devuelve mayor(a, 3) + 1; }`;
  const cambian = (
    de: string,
    a: string,
  ): Readonly<Partial<Record<NombreDeHoja, readonly [number, number]>>> =>
    Object.fromEntries(
      HOJAS.flatMap((cual) => {
        const { nuevas, quitadas } = comparar(enHojas(FUENTE), enHojas(FUENTE.replace(de, a)), cual);
        return nuevas.size + quitadas === 0 ? [] : [[cual, [nuevas.size, quitadas]]];
      }),
    );

  it('un comentario al final no cambia nada en ninguna etapa', () => {
    expect(cambian('+ 1; }', '+ 1; } # y ya está')).toEqual({});
  });

  it('otro número se nota en todas, en una sola línea', () => {
    expect(cambian('a, 3', 'a, 4')).toEqual(Object.fromEntries(HOJAS.map((cual) => [cual, [1, 1]])));
  });

  it('leer otro campo también se nota en todas', () => {
    expect(Object.keys(cambian('p.vx', 'p.x'))).toEqual(Array.from(HOJAS));
  });

  it('una línea más no arrastra a las de detrás, aunque se numeren de otra manera', () => {
    // En LLVM son siete: cambiar el signo también puede no caber, y hay que preguntarlo. La que se va es la que decía
    // en qué columna estaba el producto.
    expect(cambian('devuelve b * 2', 'devuelve -b * 2')).toMatchObject({
      pila: [1, 0],
      llvm: [7, 1],
      intermedio: [2, 1],
    });
  });
});
