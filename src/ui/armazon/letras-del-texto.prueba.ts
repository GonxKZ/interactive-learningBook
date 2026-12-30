import { describe, expect, it } from 'vitest';
import { letrasDelTexto } from './letras-del-texto.ts';

const nombres = (html: string): readonly string[] =>
  letrasDelTexto(html).map((ruta) => /estratos-(.*?)\.[0-9a-f]{10}\.woff2$/u.exec(ruta)?.[1] ?? ruta);

describe('qué letras se precargan además de las de siempre', () => {
  it('ninguna, si basta con las de siempre', () => {
    expect(nombres('<p>¿Cuántos bytes ocupa la señal? «Ocho», 3 × 2 ≤ 6 → sí.</p>')).toEqual([]);
  });
  it('las de los exponentes y las de los apellidos de fuera', () => {
    expect(nombres('<p>Son 2⁻⁷ segundos.</p>')).toEqual(['texto-400-signos']);
    expect(nombres('<li>Mihajlović, <em>Euler</em></li>')).toEqual(['texto-400-europeo']);
  });
  it('en negrita, las de la negrita, y en cursiva, las de la cursiva', () => {
    expect(nombres('<p>Son <strong>10⁻⁹</strong>.</p>')).toEqual(['texto-600-signos']);
    expect(nombres('<h2>Cuánto es 2⁶⁴</h2>')).toEqual(['texto-600-signos']);
    expect(nombres('<p>De <em>Łukasiewicz</em>.</p>')).toEqual(['texto-400-cursiva-europeo']);
    expect(nombres('<p><strong>a</strong> 2⁶</p>')).toEqual(['texto-400-signos']);
  });
  it('cada una una vez', () => {
    expect(nombres('<p>2⁶ y 2⁷</p><p>2⁸ <b>2⁹</b></p>')).toEqual(['texto-400-signos', 'texto-600-signos']);
  });
  it('entiende los caracteres escritos con su número', () => {
    expect(nombres('<p>2&#8310; o 2&#x2076;</p>')).toEqual(['texto-400-signos']);
    expect(nombres('<p>2&#178; y &amp;#8310;</p>')).toEqual([]);
  });
  it('no cuenta lo que se escribe con otra letra ni lo que no se ve', () => {
    for (const html of [
      '<pre><code>x⁶</code></pre>',
      '<p>El <code>x⁶</code></p>',
      '<script type="application/json">{"a":"x⁶"}</script>',
      '<style>.a::before { content: "⁶" }</style>',
      '<template><p>x⁶</p></template>',
      '<svg><text>x⁶</text></svg>',
      '<span class="katex"><span class="mord">x⁶</span></span>',
      '<p title="x⁶ > 2">x</p>',
      '<!-- x⁶ --><p>x</p>',
    ])
      expect(nombres(html), html).toEqual([]);
  });
  it('y sigue contando detrás de lo que se ha saltado', () => {
    expect(nombres('<pre><code>x</code></pre><p>x⁶</p>')).toEqual(['texto-400-signos']);
    expect(nombres('<span class="katex"><span>x</span></span> x⁶')).toEqual(['texto-400-signos']);
    expect(nombres('<p>una<br>dos <img src="a.png"> x⁶</p>')).toEqual(['texto-400-signos']);
  });
});
