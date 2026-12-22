import { describe, expect, it } from 'vitest';
import type { Explicacion, TablaExplicada } from '#dominio/explicaciones/tabla.ts';
import { idsDePapeles, leerTabla, ponerBotones, textoDe } from './papeles.ts';

const explicacion = (con: string): Explicacion => ({
  causa: 'Porque sí.',
  cuando: 'Siempre.',
  casos: [{ cuando: 'Siempre', pasa: 'Lo mismo.', visto: null }],
  relaciones: [{ con, explicacion: 'Van juntas.' }],
  citas: [],
});
const tabla: TablaExplicada = {
  id: 'tab-quien',
  filas: [
    { id: 'c', rotulo: 'C, con `free`', ...explicacion('java'), celdas: [] },
    { id: 'java', rotulo: 'Java', ...explicacion('c'), celdas: [{ columna: 'Cuándo', ...explicacion('c') }] },
  ],
};
const escrita =
  '<table><thead><tr><td></td><th>Quién</th><th>Cuándo</th></tr></thead><tbody>' +
  '<tr><th scope="row">C, con <code>free</code></th><td>Tú</td><td>Ya</td></tr>\n' +
  '<tr><th scope="row"> Java </th><td>Él</td><td align="right">Cuando <a href="/x/">puede</a></td></tr>' +
  '</tbody></table>';

describe('textoDe', () => {
  it('quita las etiquetas, junta los espacios y lee las entidades', () => {
    expect(textoDe('<code>a &lt; b</code>\n  &amp;&nbsp;c &#8722;1 &#x41; &quot;x&quot;')).toBe(
      'a < b & c −1 A "x"',
    );
  });

  it('una entidad que no conoce la deja como está', () => {
    expect(textoDe('&raro; y &AMP;')).toBe('&raro; y &');
  });
});

describe('leerTabla', () => {
  it('lee las cabeceras y la primera celda de cada fila', () => {
    expect(leerTabla(escrita)).toEqual({
      cabeceras: ['', 'Quién', 'Cuándo'],
      rotulos: ['C, con free', 'Java'],
    });
  });

  it('sin tabla no hay nada', () => {
    expect(leerTabla('<p>| a |</p>')).toEqual({ cabeceras: [], rotulos: [] });
  });
});

it('idsDePapeles da a cada clave su papel', () => {
  expect([...idsDePapeles(tabla, leerTabla(escrita))]).toEqual([
    ['c', 'tab-quien--c'],
    ['java', 'tab-quien--java'],
    ['java/Cuándo', 'tab-quien--java--2'],
  ]);
});

describe('ponerBotones', () => {
  const lista = ponerBotones(escrita, tabla);

  it('la primera celda de una fila explicada es un botón que abre su papel', () => {
    expect(lista).toContain(
      '<tr data-papel="tab-quien--c"><th scope="row" data-papel="tab-quien--c"><button type="button" class="ed-toca" popovertarget="tab-quien--c">C, con <code>free</code></button></th><td>Tú</td><td>Ya</td></tr>',
    );
  });

  it('si la celda tiene un enlace, el botón va detrás y dice de qué es', () => {
    expect(lista).toContain(
      '<td align="right" data-papel="tab-quien--java--2">Cuando <a href="/x/">puede</a><button type="button" class="ed-toca" popovertarget="tab-quien--java--2" data-esquina aria-label="Por qué: Cuando puede"></button></td>',
    );
  });

  it('no toca la cabecera ni las filas sin explicar', () => {
    expect(lista).toContain('<thead><tr><td></td><th>Quién</th><th>Cuándo</th></tr></thead>');
    const otra = escrita.replace(' Java ', 'Rust');
    expect(ponerBotones(otra, tabla)).toContain('<tr><th scope="row">Rust</th>');
  });
});
