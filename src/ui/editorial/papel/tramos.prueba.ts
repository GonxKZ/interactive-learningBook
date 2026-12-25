import { describe, expect, it } from 'vitest';
import { bloquesDe, empiezaLargo, plieguesDe, tramosDe } from './tramos.ts';

const parrafo = (palabras: number) => `<p>${Array.from({ length: palabras }, () => 'ola').join(' ')}</p>`;

describe('los bloques de un texto', () => {
  it('son los que están uno debajo de otro, con todo lo que llevan dentro', () => {
    expect(bloquesDe('<p>uno <em>dos</em></p>\n<ul><li>a</li><li>b</li></ul>\n<pre>x\ny</pre>')).toEqual([
      '<p>uno <em>dos</em></p>',
      '\n<ul><li>a</li><li>b</li></ul>',
      '\n<pre>x\ny</pre>',
    ]);
  });

  it('una etiqueta en línea, un salto o un comentario no separan nada', () => {
    const suelto = 'Son <code>4</code> bytes,<br>como <a href="/x/">aquí</a>.<!-- <p>no</p> -->';
    expect(bloquesDe(suelto)).toEqual([suelto]);
  });

  it('los símbolos dentro de un atributo, de un estilo o de un programa no son etiquetas', () => {
    const raro = '<p title="a > b </p>">x</p>';
    const hoja = '<style>.a > .b::before { content: "<p>" }</style>';
    const guion = '<script type="module">if (a < b) document.write("</p>");</script>';
    expect(bloquesDe(raro + hoja + guion)).toEqual([raro, hoja, guion]);
  });

  it('un dibujo con elementos cerrados en sí mismos es un solo bloque', () => {
    const dibujo = '<svg viewBox="0 0 1 1"><path d="M0 0"/><g><circle r="1" /></g></svg>';
    expect(bloquesDe(`${dibujo}<hr>${parrafo(1)}`)).toEqual([dibujo, '<hr>', parrafo(1)]);
  });
});

describe('los tramos que tapa cada hoja', () => {
  it('juntan bloques cortos hasta donde cabe en una hoja', () => {
    const tres = parrafo(30) + parrafo(30) + parrafo(60);
    expect(tramosDe(tres).map(({ html }) => html)).toEqual([parrafo(30) + parrafo(30), parrafo(60)]);
  });

  it('un bloque largo va entero en el suyo', () => {
    expect(tramosDe(parrafo(200))).toEqual([{ html: parrafo(200), lineas: 19 }]);
  });

  it('una hoja de estilos no ocupa y va con lo que viene detrás', () => {
    const hoja = '<style>p{}</style>';
    expect(tramosDe(parrafo(100) + hoja + parrafo(20)).map(({ html }) => html)).toEqual([
      parrafo(100),
      hoja + parrafo(20),
    ]);
  });

  it('un módulo al final va con lo de antes: no lleva una hoja que no tapa nada', () => {
    const guion = '<script type="module" src="x"></script>';
    expect(tramosDe(parrafo(100) + guion)).toEqual([{ html: parrafo(100) + guion, lineas: 10 }]);
    expect(tramosDe(guion)).toEqual([{ html: guion, lineas: 0 }]);
  });

  it('un programa ocupa sus líneas', () => {
    expect(tramosDe('<pre><code>a\nb\nc</code></pre>')[0]?.lineas).toBe(4);
  });

  it('una lista ocupa al menos una línea por punto, y una tabla, una por fila', () => {
    expect(tramosDe('<ol><li>a</li><li>b</li><li>c</li></ol>')[0]?.lineas).toBe(3);
    expect(tramosDe('<table><tr><td>a</td><td>b</td></tr><tr><td>c</td></tr></table>')[0]?.lineas).toBe(2);
  });

  it('sin nada que tapar no hay hojas', () => {
    expect(tramosDe('  \n')).toEqual([]);
  });
});

describe('si lo primero es largo', () => {
  const programa = (lineas: number): string =>
    `<pre class="codigo-texto"><code>${'x\n'.repeat(lineas)}</code></pre>`;
  it.each([
    ['un programa', `<figure class="codigo" id="a"><figcaption>a.rs</figcaption>${programa(20)}</figure>`],
    ['con su hoja de estilos delante', `<style>p{}</style><figure class="salida">${programa(9)}</figure>`],
    ['un listado sin marco', programa(20)],
    ['un párrafo', parrafo(120)],
    ['texto suelto', `<code>x</code> ${'ola '.repeat(120)}`],
    ['una lista', `<ol>${'<li>a</li>'.repeat(9)}</ol>`],
    ['una tabla', `<div class="tabla"><table>${'<tr><td>a</td></tr>'.repeat(9)}</table></div>`],
  ])('%s se puede partir entre dos páginas', (_, html) => {
    expect(empiezaLargo(tramosDe(html + parrafo(5)))).toBe(true);
  });

  it.each([
    ['lo que cabe bajo una hoja', parrafo(60)],
    ['un dibujo, que no se parte', `<figure><svg><text>${'ola '.repeat(120)}</text></svg></figure>`],
    ['un componente', `<es-rayosx>${parrafo(200)}</es-rayosx>`],
    ['nada', ''],
  ])('%s, no', (_, html) => {
    expect(empiezaLargo(tramosDe(html))).toBe(false);
  });

  it('solo cuenta lo primero', () => {
    expect(empiezaLargo(tramosDe(parrafo(60) + parrafo(200)))).toBe(false);
  });
});

describe('los pliegues de una hoja', () => {
  it('van de dos en dos, para que al cerrarse quede plana, y ninguno es muy alto', () => {
    expect([1, 3, 6, 9, 19, 80].map((lineas) => plieguesDe(lineas))).toEqual([2, 2, 4, 4, 10, 12]);
  });
});
