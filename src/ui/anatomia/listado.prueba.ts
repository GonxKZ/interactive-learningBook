import { describe, expect, it } from 'vitest';
import type { Trozo } from '#dominio/anatomia/trocear.ts';
import type { LineaColoreada } from '../evidencia/codigo/colorear.ts';
import { cortesDe, listadoHtml, PALABRA_LARGA } from './listado.ts';

/** `int a;` y, en la línea de abajo, `a < 1`. */
const LINEAS: readonly LineaColoreada[] = [
  [
    { texto: 'int', clase: 'clave' },
    { texto: ' a;', clase: null },
  ],
  [
    { texto: 'a < ', clase: null },
    { texto: '1', clase: 'constante' },
  ],
];
const texto = (desde: number, hasta: number): Trozo => ({ clase: 'texto', desde, hasta });
const pieza = (id: string, desde: number, hasta: number, extra: object = {}): Trozo => ({
  clase: 'pieza',
  id,
  desde,
  hasta,
  repetida: false,
  renglones: null,
  dentro: [texto(desde, hasta)],
  ...extra,
});

const linea = (html: string, sangria = 0): string =>
  sangria === 0
    ? `<span class="renglon">${html}</span>`
    : `<span class="renglon" style="--sangria:${String(sangria)}"><span class="sangria">${' '.repeat(sangria)}</span>${html}</span>`;
/** Un programa sin colores, para mirar solo cómo se reparte. */
const enNegro = (programa: string): readonly LineaColoreada[] =>
  programa.split('\n').map((suya) => (suya === '' ? [] : [{ texto: suya, clase: null }]));

describe('listadoHtml', () => {
  it('pone cada línea en su bloque, con sus colores, y escapa lo que HTML entendería', () => {
    expect(listadoHtml([texto(0, 12)], LINEAS)).toBe(
      linea('<span class="tk-clave">int</span> <wbr>a;\n') +
        linea('a <wbr>&lt; <wbr><span class="tk-constante">1</span>'),
    );
  });

  it('parte una mancha de color por donde empieza y acaba una pieza', () => {
    expect(listadoHtml([texto(0, 1), pieza('nt', 1, 3), texto(3, 4)], LINEAS)).toBe(
      linea(
        '<span class="tk-clave">i</span>' +
          '<span class="trozo" data-pieza="nt"><span><span class="tk-clave">nt</span></span></span> <wbr>',
      ),
    );
  });

  it('dice qué piezas se repiten y cuáles tienen partes, y mete en las de líneas enteras su llave', () => {
    const hija = pieza('todo/a', 7, 8, { repetida: true });
    const todo = pieza('todo', 0, 12, { renglones: { desde: 1, hasta: 2 }, dentro: [hija] });
    expect(listadoHtml([todo], LINEAS)).toBe(
      [
        '<span class="trozo" data-pieza="todo" data-con-partes data-renglones><span>',
        linea('<span class="tk-clave">int</span> <wbr>a;\n'),
        linea(
          '<span class="trozo" data-pieza="todo/a" data-repetida><span>a</span></span> <wbr>&lt; <wbr><span class="tk-constante">1</span>',
        ),
        '</span><i class="llave" data-pieza="todo" style="--nivel:0" aria-hidden="true"></i></span>',
      ].join(''),
    );
  });

  it('una pieza de líneas enteras se lleva la sangría de la primera y el salto de la última', () => {
    const programa = 'f {\n  a\n  b\n}\n';
    const dentro = pieza('dentro', 6, 11, { renglones: { desde: 2, hasta: 3 } });
    const todo = pieza('todo', 0, 13, { renglones: { desde: 1, hasta: 4 }, dentro: [dentro] });
    const html = listadoHtml([todo, texto(13, 14)], enNegro(programa));
    expect(html).toContain(
      [
        'data-renglones><span>',
        linea('a\n', 2),
        linea('b\n', 2),
        '</span><i class="llave" data-pieza="dentro" style="--nivel:1" aria-hidden="true"></i></span>',
        linea('}\n'),
      ].join(''),
    );
    expect(html.replace(/<[^>]+>/gu, '')).toBe(programa);
  });

  it('una pieza que empieza a mitad de una línea sigue en otro trozo, sin la sangría', () => {
    const programa = 'x = f(1,\n      2);\n';
    const llamada = pieza('llamada', 4, 17, { dentro: [texto(4, 15), pieza('dos', 15, 16), texto(16, 17)] });
    expect(listadoHtml([texto(0, 4), llamada, texto(17, 19)], enNegro(programa))).toBe(
      linea(
        'x <wbr>= <wbr><span class="trozo" data-pieza="llamada" data-con-partes><span>f(1,\n</span></span>',
      ) +
        linea(
          '<span class="trozo" data-pieza="llamada" data-repetida data-sigue data-con-partes><span>' +
            '<span class="trozo" data-pieza="dos"><span>2</span></span>)</span></span>;\n',
          6,
        ),
    );
  });

  it('una palabra que no cabe en un móvil se parte detrás de una barra, de un paréntesis o del «<» de una plantilla', () => {
    const partida = (programa: string): string =>
      listadoHtml([texto(0, programa.length)], enNegro(programa))
        .replaceAll('<wbr>', '·')
        .replace(/<[^>]+>/gu, '');
    expect(partida('/usr/lib/gcc/x86_64-linux-gnu/15/crtbeginS.o')).toBe(
      '/·usr/·lib/·gcc/·x86_64-linux-gnu/·15/·crtbeginS.o',
    );
    expect(partida('std::launder(reinterpret_cast<Carta*>(bytes_));')).toBe(
      'std::launder(·reinterpret_cast&lt;·Carta*&gt;(·bytes_));',
    );
    expect(partida('std::chrono::duration_cast<std::chrono::milliseconds>(fotograma);')).toBe(
      'std::chrono::duration_cast&lt;·std::chrono::milliseconds&gt;(·fotograma);',
    );
    expect(partida('valor_de_la_izquierda<<=desplazamiento<=que_cabe')).toBe(
      'valor_de_la_izquierda&lt;&lt;=desplazamiento&lt;=que_cabe',
    );
    expect(partida('mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32')).toBe(
      'mma.·sync.·aligned.·m16n8k16.·row.·col.·f32.·f16.·f16.·f32',
    );
    // Una constante que no cabe se parte por sus guiones bajos. La que cabe, y un nombre en minúsculas, no.
    expect(partida('f(VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT,VK_ACCESS_2_NONE)')).toBe(
      'f(·VK_·PIPELINE_·STAGE_·COLOR_·ATTACHMENT_·OUTPUT_·BIT,VK_ACCESS_2_NONE)',
    );
    expect(partida('un_nombre_en_minusculas_que_tampoco_cabe_entero')).toBe(
      'un_nombre_en_minusculas_que_tampoco_cabe_entero',
    );
    expect(partida('accepted_proposals=self.accepted_proposals==otras')).toBe(
      'accepted_proposals=·self.accepted_proposals==otras',
    );
    expect(partida('/usr/lib/crti.o -> f(1)')).toBe('/usr/lib/crti.o ·-&gt; ·f(1)');
  });

  it('una palabra que cabe justa se parte también si la línea empieza muy adentro', () => {
    const palabra = '!record.compare_exchange(visto,x';
    const cortes = (sangria: string): readonly number[] =>
      [...cortesDe(`a\n${sangria}${palabra}`)].filter((corte) => corte > sangria.length + 2);
    expect(palabra).toHaveLength(PALABRA_LARGA);
    expect(cortes('    ')).toEqual([]);
    expect(cortes('       ')).toEqual([9 + palabra.indexOf('visto')]);
    expect(cortes('\t\t')).toEqual([4 + palabra.indexOf('visto')]);
  });

  it('no parte una línea por la sangría, y cuenta un tabulador como cuatro', () => {
    expect(listadoHtml([texto(0, 4)], enNegro('\ta b'))).toBe(
      '<span class="renglon" style="--sangria:4"><span class="sangria">\t</span>a <wbr>b</span>',
    );
  });
});
