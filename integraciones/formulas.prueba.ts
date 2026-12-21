import type { Element, ElementContent, Root } from 'hast';
import { VFile } from 'vfile';
import { describe, expect, test } from 'vitest';
import { barraQueParteLaCelda, dibujarFormula, dolaresDudosos, formulas } from './formulas.ts';

describe('dolaresDudosos', () => {
  /** Lo que diría de `escrito`, tal como aparece dentro de `texto`. */
  const juzgar = (texto: string, escrito: string): string | null => {
    const inicio = texto.indexOf(escrito);
    return dolaresDudosos(texto, inicio, inicio + escrito.length);
  };

  test('una fórmula clara pega los dólares a lo que encierra y no a lo de fuera', () => {
    expect(juzgar('Cabe en $2^6$ bytes.', '$2^6$')).toBeNull();
    expect(juzgar('Al final: $x$', '$x$')).toBeNull();
    expect(juzgar('$x$ al principio', '$x$')).toBeNull();
    expect(juzgar('El $n$-ésimo, ($k$) y ¿$y$?', '$n$')).toBeNull();
    expect(juzgar('El $n$-ésimo, ($k$) y ¿$y$?', '$k$')).toBeNull();
    expect(juzgar('En línea $$a+b$$ bien.', '$$a+b$$')).toBeNull();
  });

  test('los dólares de la terminal, de un precio o de Bash/Makefile no son una fórmula clara', () => {
    expect(juzgar('Las variables $HOME y $PATH del intérprete.', '$HOME y $')).toBe(
      'el dólar que la cierra va detrás de un espacio',
    );
    expect(juzgar('Cuesta 5 $ y luego 10 $ más.', '$ y luego 10 $')).toBe(
      'el dólar que la abre va seguido de un espacio',
    );
    expect(juzgar('En la consola: $ ls y luego $ pwd.', '$ ls y luego $')).toBe(
      'el dólar que la abre va seguido de un espacio',
    );
    expect(juzgar('En Bash, $$ es el PID del proceso y $$ el mismo.', '$$ es el PID del proceso y $$')).toBe(
      'el dólar que la abre va seguido de un espacio',
    );
    expect(juzgar('En un Makefile, $$HOME y $$PATH pasan al shell.', '$$HOME y $$')).toBe(
      'el dólar que la cierra va detrás de un espacio',
    );
  });

  test('ni los que van pegados a una palabra o a una cifra por fuera', () => {
    expect(juzgar('Valen $a$5 cada uno.', '$a$')).toBe('el dólar que la cierra va pegado a «5»');
    expect(juzgar('Mira $HOME/$USER ahora.', '$HOME/$')).toBe('el dólar que la cierra va pegado a «U»');
    expect(juzgar('Son US$5 y 3US$ más.', '$5 y 3US$')).toBe('el dólar que la abre va pegado a «S»');
    expect(juzgar('Un a$$x$$ mal pegado.', '$$x$$')).toBe('el dólar que la abre va pegado a «a»');
    expect(juzgar('Un $$x$$5 mal pegado.', '$$x$$')).toBe('el dólar que la cierra va pegado a «5»');
  });
});

describe('dolaresDudosos con lo que hay dentro', () => {
  const juzgar = (texto: string, escrito: string): string | null => {
    const inicio = texto.indexOf(escrito);
    return dolaresDudosos(texto, inicio, inicio + escrito.length);
  };

  test.each([
    ['Los argumentos "$@" y "$*" se parecen.', '$@" y "$', 'dentro hay «@», que no es de una fórmula'],
    ['Con $x"$ se acaba.', '$x"$', 'dentro hay «"», que no es de una fórmula'],
    ['Escribe $(pwd)/$(whoami) y mira.', '$(pwd)/$', 'el dólar que la cierra va pegado a «(»'],
    ['Con $^/$(CC) en el Makefile.', '$^/$', 'el dólar que la cierra va pegado a «(»'],
    ['Con $@/$< en el Makefile.', '$@/$', 'el dólar que la cierra va detrás de «/»'],
    ['Va $HOME/$? al final.', '$HOME/$', 'el dólar que la cierra va detrás de «/»'],
    ['Va $HOME:$* al final.', '$HOME:$', 'el dólar que la cierra va detrás de «:»'],
    ['Va $HOME-$# al final.', '$HOME-$', 'el dólar que la cierra va pegado a «#»'],
    ['Cuesta $5 y 10$ en la tienda.', '$5 y 10$', 'dentro hay texto corriente: «5 y 10»'],
    ['Son $5, o 10$ más.', '$5, o 10$', 'dentro hay texto corriente: «5, o 10»'],
    ['Con $HOME y 10$ más.', '$HOME y 10$', 'dentro hay texto corriente: «HOME y»'],
    ['Si $HOME, el que vale 5$, cambia.', '$HOME, el que vale 5$', 'dentro hay texto corriente: «el que»'],
    ['Con $x \\ne y$ si no $x si y$.', '$x si y$', 'dentro hay texto corriente: «si y»'],
  ])('en «%s» no hay una fórmula', (texto, escrito, motivo) => {
    expect(juzgar(texto, escrito)).toBe(motivo);
  });

  test.each([
    '$i + jk + l$',
    '$0 \\le ij < n$',
    '$x \\cdot ab \\cdot y$',
    '$w = abba$',
    '$x y z$',
    '$3 a 2^k$',
    '$m 2^e$',
    "$f'(x)$",
    '$t_{acceso} = 80$',
    '$\\text{si } x > 0 \\text{ y no } 10$',
    '$\\operatorname{lcm}(a, b)$',
    '$\\begin{cases} 1 & x \\\\ 0 & y \\end{cases}$',
    '$O(n \\log n)$',
    '$[0, 1)$',
    '$\\alpha x$',
  ])('%s sí es una fórmula', (escrito) => {
    expect(juzgar(`Es ${escrito}, y ya.`, escrito)).toBeNull();
  });
});

describe('barraQueParteLaCelda', () => {
  test('una barra sin escapar dentro de una fórmula de la fila', () => {
    expect(barraQueParteLaCelda('| $a|b$ | barra sin escapar |')).toEqual({
      escrito: '$a|b$',
      es: 'formula',
    });
    expect(barraQueParteLaCelda('| $x$ | $|y|$ |')).toEqual({ escrito: '$|y|$', es: 'formula' });
    expect(barraQueParteLaCelda('| $$a|b$$ | x |')).toEqual({ escrito: '$$a|b$$', es: 'formula' });
  });

  test('aunque dentro haya palabras, porque la celda ya se ha partido', () => {
    expect(barraQueParteLaCelda('| $el valor |x|$ | B |')).toEqual({
      escrito: '$el valor |x|$',
      es: 'formula',
    });
  });

  test('o dentro de un código, que en una tabla también se parte', () => {
    expect(barraQueParteLaCelda('| `a|b` | x |')).toEqual({ escrito: '`a|b`', es: 'codigo' });
    expect(barraQueParteLaCelda('| ``$a | $b`` | x |')).toEqual({ escrito: '``$a | $b``', es: 'codigo' });
  });

  test('una barra invertida doble no escapa la barra que la sigue', () => {
    expect(barraQueParteLaCelda('| $a \\\\| b$ |')).toEqual({ escrito: '$a \\\\| b$', es: 'formula' });
  });

  test('la barra escrita de otra forma, o entre dólares que no son una fórmula', () => {
    expect(barraQueParteLaCelda('| $a \\vert b$ | $\\mid$ |')).toBeNull();
    expect(barraQueParteLaCelda('| $\\|x\\|$ | `a\\|b` |')).toBeNull();
    expect(barraQueParteLaCelda('| `$a` | `$b` |')).toBeNull();
    expect(barraQueParteLaCelda('| \\$a | b\\$ |')).toBeNull();
    expect(barraQueParteLaCelda('| \\`a | b\\` |')).toBeNull();
    expect(barraQueParteLaCelda('| $PATH | $x$ |')).toBeNull();
    expect(barraQueParteLaCelda('| precio 5$ | $3 |')).toBeNull();
    expect(barraQueParteLaCelda('| `sin cerrar | x |')).toBeNull();
  });

  test('unos dólares que no son una fórmula no esconden la que viene después', () => {
    expect(barraQueParteLaCelda('| $PATH | $a|b$ |')).toEqual({ escrito: '$a|b$', es: 'formula' });
  });
});

describe('dibujarFormula', () => {
  test('una fórmula corriente se dibuja sin pedir permiso para nada', () => {
    const { html, sinPermiso } = dibujarFormula('\\frac{1}{2} k x^2', false);
    expect(html).toContain('class="katex"');
    expect(sinPermiso).toEqual([]);
  });

  test('un enlace o una imagen dentro de la fórmula no se dibuja, y se sabe qué lo pide', () => {
    expect(
      dibujarFormula('\\href{https://ejemplo.org}{x} + \\href{https://otro.org}{y}', false).sinPermiso,
    ).toEqual(['\\href']);
    expect(dibujarFormula('\\url{https://ejemplo.org}', false).sinPermiso).toEqual(['\\url']);
    expect(dibujarFormula('x + \\includegraphics{a.png}', true).sinPermiso).toEqual(['\\includegraphics']);
  });

  test('las extensiones de HTML ya lanzan en el modo estricto', () => {
    expect(() => dibujarFormula('\\htmlClass{a}{y}', false)).toThrow(/strict mode/u);
  });

  test('lo que KaTeX no entiende lanza, como antes', () => {
    expect(() => dibujarFormula('\\frac{1}{2', false)).toThrow(/KaTeX parse error/u);
  });
});

describe('complemento formulas', () => {
  const posicion = (fuente: string, trozo: string, linea = 1) => {
    const inicio = fuente.indexOf(trozo);
    return {
      start: { line: linea, column: 1, offset: inicio },
      end: { line: linea, column: trozo.length + 1, offset: inicio + trozo.length },
    };
  };

  const nodo = (
    tagName: string,
    children: ElementContent[],
    position?: Element['position'],
    properties: Element['properties'] = {},
  ): Element => ({
    type: 'element',
    tagName,
    properties,
    children,
    ...(position === undefined ? {} : { position }),
  });

  const formulaEnLinea = (fuente: string, escrito: string, linea = 1): Element =>
    nodo(
      'code',
      [{ type: 'text', value: escrito.replace(/^\$+|\$+$/gu, '') }],
      posicion(fuente, escrito, linea),
      { className: ['language-math'] },
    );

  const aplicar = (fuente: string, hijos: Element[]): Root => {
    const arbol: Root = { type: 'root', children: hijos };
    formulas()(arbol, new VFile(fuente));
    return arbol;
  };

  test('añade la hoja de estilos solo si el capítulo tiene alguna fórmula', () => {
    const sinFormulas = aplicar('Texto llano.', [nodo('p', [{ type: 'text', value: 'Texto llano.' }])]);
    expect(sinFormulas.children[0]?.type).toBe('element');

    const fuente = 'Energía $E = mc^2$.';
    const conFormula = aplicar(fuente, [nodo('p', [formulaEnLinea(fuente, '$E = mc^2$')])]);
    expect(conFormula.children[0]?.type).toBe('mdxjsEsm');
  });

  test('unos dólares sueltos dentro de un titular dan el aviso de dólares, no el de fórmula en titular', () => {
    const fuente = '## Variables $HOME y $PATH';
    expect(() =>
      aplicar(fuente, [nodo('h2', [formulaEnLinea(fuente, '$HOME y $')], posicion(fuente, fuente))]),
    ).toThrow(/«\$HOME y \$» no es una fórmula clara: el dólar que la cierra va detrás de un espacio/u);
  });

  test('una fórmula clara en un titular detiene la construcción', () => {
    const fuente = '## Energía $E = mc^2$';
    expect(() =>
      aplicar(fuente, [nodo('h2', [formulaEnLinea(fuente, '$E = mc^2$')], posicion(fuente, fuente))]),
    ).toThrow(/El titular «## Energía \$E = mc\^2\$» lleva una fórmula/u);
  });

  test('una barra dentro de un código en una tabla detiene la construcción con su arreglo', () => {
    const fuente = '| `a|b` | orden |';
    expect(() => aplicar(fuente, [nodo('tr', [], posicion(fuente, fuente, 4))])).toThrow(
      /El código «`a\|b`» lleva una «\|».*Escríbela como \\\|/u,
    );
  });

  test('una barra en la cabecera de una tabla que se deshizo en párrafo también detiene la construcción', () => {
    for (const [fuente, esperado] of [
      ['| $|x|$ | B |\n|---|---|\n| 1 | 2 |', /La fórmula «\$\|x\|\$» lleva una «\|»/u],
      ['| `a|b` | B |\n|---|---|\n| 1 | 2 |', /El código «`a\|b`» lleva una «\|»/u],
      ['$|x|$ | Nombre\n---|---\n1 | valor', /La fórmula «\$\|x\|\$» lleva una «\|»/u],
      ['> | $|x|$ | B |\n> |---|---|\n> | 1 | 2 |', /La fórmula «\$\|x\|\$» lleva una «\|»/u],
    ] as const) {
      expect(() => aplicar(fuente, [nodo('p', [], posicion(fuente, fuente, 3))])).toThrow(esperado);
    }

    const conLineaAntes = 'Mira esto:\n| $|x|$ | B |\n|---|---|';
    let linea = 0;
    try {
      aplicar(conLineaAntes, [nodo('p', [], posicion(conLineaAntes, conLineaAntes, 5))]);
    } catch (error) {
      if (error instanceof Error && 'line' in error && typeof error.line === 'number') linea = error.line;
    }
    expect(linea).toBe(6);

    const sinTabla = 'Un párrafo con $|x|$ y luego\n---\npero sin barra separadora.';
    expect(() => aplicar(sinTabla, [nodo('p', [], posicion(sinTabla, sinTabla, 1))])).not.toThrow();
  });

  test('reúne varios problemas del mismo capítulo y solo escribe cada arreglo una vez', () => {
    const filaFormula = '| $a|b$ | x |';
    const filaCodigo = '| `c|d` | y |';
    const lineaUno = 'Variables $HOME y $PATH.';
    const lineaDos = 'Cuesta 5 $ y 10 $.';
    const fuente = [lineaUno, lineaDos, filaFormula, filaCodigo].join('\n');
    const ejecutar = () =>
      aplicar(fuente, [
        nodo('p', [formulaEnLinea(fuente, '$HOME y $', 1)]),
        nodo('p', [formulaEnLinea(fuente, '$ y 10 $', 2)]),
        nodo('tr', [], posicion(fuente, filaFormula, 3)),
        nodo('tr', [], posicion(fuente, filaCodigo, 4)),
      ]);

    let mensaje = '';
    try {
      ejecutar();
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toContain('«$HOME y $» no es una fórmula clara');
    expect(mensaje).toContain('· Línea 2: «$ y 10 $» no es una fórmula clara');
    expect(mensaje).toContain('· Línea 3: La fórmula «$a|b$» lleva una «|»');
    expect(mensaje).toContain('Escríbela como \\vert');
    expect(mensaje).toContain('· Línea 4: El código «`c|d`» lleva una «|»');
    expect(mensaje).toContain('Escríbela como \\|');
    expect(mensaje.match(/Si son los dólares de una orden/gu)).toHaveLength(1);
  });
});
