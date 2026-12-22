import { describe, expect, it } from 'vitest';
import { bloquesDe, plieguesDe, tramosDe } from './tramos.ts';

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

describe('los pliegues de una hoja', () => {
  it('van de dos en dos, para que al cerrarse quede plana, y ninguno es muy alto', () => {
    expect([1, 3, 6, 9, 19, 80].map((lineas) => plieguesDe(lineas))).toEqual([2, 2, 4, 4, 10, 12]);
  });
});
