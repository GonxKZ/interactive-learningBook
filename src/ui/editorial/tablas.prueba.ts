import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { rotularTabla } from './tablas.ts';

const fila = (celdas: readonly string[], etiqueta = 'td') =>
  `<tr>${celdas.map((celda) => `<${etiqueta}>${celda}</${etiqueta}>`).join('')}</tr>`;
const tabla = (cabeza: readonly string[], filas: readonly (readonly string[])[]) =>
  `<table><thead>${fila(cabeza, 'th')}</thead><tbody>${filas.map((celdas) => fila(celdas)).join('')}</tbody></table>`;
const texto = (html: string) => html.replace(/<[^>]*>/gu, '');

describe('rotularTabla', () => {
  it('hace cabecera de su fila a la primera celda del cuerpo, con sus atributos', () => {
    expect(
      rotularTabla('<table><tbody><tr>\n<td align="left">C</td><td>1972</td></tr></tbody></table>'),
    ).toBe('<table><tbody><tr>\n<th scope="row" align="left">C</th><td>1972</td></tr></tbody></table>');
  });

  it('una celda vacía no es cabecera de nada, ni en el cuerpo ni en la esquina', () => {
    expect(rotularTabla(tabla(['', 'C'], [['', 'x']]))).toBe(
      '<table><thead><tr><td></td><th>C</th></tr></thead><tbody><tr><td></td><td>x</td></tr></tbody></table>',
    );
  });

  it('no toca la cabecera de las columnas ni lo que está fuera de una tabla', () => {
    expect(rotularTabla(tabla(['Lenguaje', 'Año'], []))).toBe(tabla(['Lenguaje', 'Año'], []));
    expect(rotularTabla('<tr><td>suelta</td></tr>')).toBe('<tr><td>suelta</td></tr>');
  });

  it('no cambia el texto, y rotular dos veces es rotular una', () => {
    const celda = fc.stringMatching(/^[a-z0-9 ]{0,6}$/u);
    const anchura = fc.integer({ min: 1, max: 4 });
    fc.assert(
      fc.property(
        anchura.chain((columnas) =>
          fc.tuple(
            fc.array(celda, { minLength: columnas, maxLength: columnas }),
            fc.array(fc.array(celda, { minLength: columnas, maxLength: columnas }), { maxLength: 4 }),
          ),
        ),
        ([cabeza, filas]) => {
          const html = tabla(cabeza, filas);
          const rotulada = rotularTabla(html);
          expect(texto(rotulada)).toBe(texto(html));
          expect(rotularTabla(rotulada)).toBe(rotulada);
          expect(rotulada.match(/<th scope="row">/gu)?.length ?? 0).toBe(
            filas.filter(([primera = '']) => primera.trim() !== '').length,
          );
        },
      ),
    );
  });
});
