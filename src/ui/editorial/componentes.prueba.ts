/**
 * Cada componente editorial, dibujado de verdad. Lo que comprueba cada uno está probado aparte, en
 * `comprobaciones.prueba.ts`; aquí se mira el HTML que deja en la página.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco, Dibujo } from '../../../pruebas/editorial/banco.ts';
import { crearLibroDePrueba, libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import type { DatosDeEditorial } from './alcance.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

const RUTA = '/src/ui/editorial/';
const dibujar = (componente: string, dibujo?: Dibujo) => banco.dibujar(`${RUTA}${componente}.astro`, dibujo);

/** El texto que se lee, sin etiquetas, ni código, ni lo oculto: para buscar espacios que sobran. */
const leido = (html: string) =>
  html
    .replace(/<pre[\s\S]*?<\/pre>/gu, ' ')
    .replace(/<(p|span)\b[^>]*\shidden[\s>][\s\S]*?<\/\1>/gu, ' ')
    .replace(/<[^>]+>/gu, '')
    .replace(/\s+/gu, ' ');

/** Una página con su alcance ya abierto, como la dejaría `<Editorial>`. */
async function pagina(datos: Partial<DatosDeEditorial> = {}) {
  const locals = {};
  const alcance = await banco.abrirAlcance(locals, '/libro/ambito-y-vida/', {
    libro: libroDePrueba,
    ...datos,
  });
  return { locals, alcance };
}

describe('en línea', () => {
  it('<T> enlaza con el glosario y abre la ficha; sin texto, usa el nombre del término', async () => {
    const { locals } = await pagina();
    expect(
      await dibujar('en-linea/T', { locals, props: { id: 'objeto' }, slots: { default: 'objetos' } }),
    ).toBe(
      '<a class="ed-t" href="/glosario/objeto/" data-abre="termino:objeto" data-elemento="termino:objeto" data-senalable>objetos</a>',
    );
    expect(await dibujar('en-linea/T', { locals, props: { id: 'vida-util' } })).toContain('>vida útil</a>');
  });

  it('<Define> marca el punto en el que se construye el término', async () => {
    const { locals } = await pagina({ capitulo: 'ambito-y-vida' });
    expect(
      await dibujar('en-linea/Define', { locals, props: { id: 'ambito' }, slots: { default: 'ámbito' } }),
    ).toBe(
      '<dfn class="ed-define" id="def-ambito" data-elemento="termino:ambito" data-senalable>ámbito</dfn>',
    );
  });

  it('<Hito> abre su ficha, y la página la lleva', async () => {
    const { locals, alcance } = await pagina();
    const html = await dibujar('en-linea/Hito', {
      locals,
      props: { id: 'ms-1960-mccarthy-lisp-gc' },
      slots: { default: 'en 1960' },
    });
    expect(html).toBe(
      '<a class="ed-hito" href="/historia/ms-1960-mccarthy-lisp-gc/" data-abre="hito:ms-1960-mccarthy-lisp-gc" data-elemento="hito:ms-1960-mccarthy-lisp-gc" data-senalable>en 1960</a>',
    );
    expect(alcance.pendientes()).toEqual(['hito:ms-1960-mccarthy-lisp-gc']);
  });

  it('<C> enlaza con un capítulo escrito y muestra su número; a uno sin escribir solo lo nombra', async () => {
    const { locals } = await pagina();
    expect(
      await dibujar('en-linea/C', {
        locals,
        props: { id: 'ambito-y-vida', a: 'vida-util' },
        slots: { default: 'la vida útil' },
      }),
    ).toBe(
      '<a class="ed-c" href="/libro/ambito-y-vida/#vida-util" data-elemento="seccion:ambito-y-vida#vida-util" data-senalable>la vida útil<span class="ed-c-numero"><span class="ed-oculto">, capítulo </span>2·3</span></a>',
    );
    const sinEscribir = await dibujar('en-linea/C', { locals, props: { id: 'lisp' } });
    expect(sinEscribir).toMatch(/^<span class="ed-c ed-c-pendiente"/u);
    expect(sinEscribir).toContain('Funciones y símbolos<span class="ed-c-numero">');
    expect(sinEscribir).not.toContain('href');
  });

  it('<F> numera cada obra la primera vez que se cita y conserva el número', async () => {
    const { locals, alcance } = await pagina();
    const citar = (id: string, en: string) => dibujar('en-linea/F', { locals, props: { id, en } });
    const primera = await citar('07-spec-2024-wg14-c23-n3220', '§6.2.4');
    await citar('07-spec-2023-wg21-cpp23-n4950', '§6.7.3');
    const otraVez = await citar('07-spec-2024-wg14-c23-n3220', '§6.2.1');
    expect(primera).toBe(
      '<a class="ed-f" href="/biblioteca/07-spec-2024-wg14-c23-n3220/" data-abre="recurso:07-spec-2024-wg14-c23-n3220" data-elemento="recurso:07-spec-2024-wg14-c23-n3220" data-lugar="§6.2.4" data-senalable><sup aria-hidden="true">1</sup><span class="ed-oculto"> (fuente 1: ISO/IEC 9899:2024 (C23) — Final Public Working Draft N3220, §6.2.4)</span><span class="ed-f-impresa" aria-hidden="true">[1, §6.2.4]</span></a>',
    );
    expect(otraVez).toContain('<sup aria-hidden="true">1</sup>');
    expect([...alcance.numeros.values()]).toEqual([1, 2]);
  });

  it('<Epi> subraya la frase y le pega a la última palabra una etiqueta que abre su explicación', async () => {
    const { locals, alcance } = await pagina();
    expect(
      await dibujar('en-linea/Epi', {
        locals,
        props: { c: 'abi' },
        slots: { default: 'El primer argumento va en rdi.' },
      }),
    ).toBe(
      '<span class="ed-epi" data-epi="abi"><span class="ed-epi-texto ed-epi-abi">El primer argumento va en </span><span class="ed-junto"><span class="ed-epi-texto ed-epi-abi">rdi.</span><button type="button" class="ed-epi-marca" data-abre="categoria:abi" disabled><span class="ed-oculto">Clase de afirmación: </span>ABI</button></span></span>',
    );
    expect([...alcance.categorias]).toEqual(['abi']);
  });

  it('sin <Editorial> se dibujan igual, sin comprobar nada', async () => {
    const locals = {};
    expect(
      await dibujar('en-linea/T', { locals, props: { id: 'tlb' }, slots: { default: 'TLB' } }),
    ).toContain('href="/glosario/tlb/"');
    const llamadas = [
      await dibujar('en-linea/F', { locals, props: { id: 'a', en: '§1' } }),
      await dibujar('en-linea/F', { locals, props: { id: 'b', en: '§2' } }),
      await dibujar('en-linea/F', { locals, props: { id: 'a', en: '§3' } }),
    ];
    expect(llamadas.map((html) => /<sup aria-hidden="true">(\d+)<\/sup>/u.exec(html)?.[1])).toEqual([
      '1',
      '2',
      '1',
    ]);
    expect(
      await dibujar('en-linea/C', { locals, props: { id: 'procesos' }, slots: { default: 'Procesos' } }),
    ).toBe('<span class="ed-c ed-c-pendiente" data-elemento="capitulo:procesos">Procesos</span>');
  });
});

describe('de estructura', () => {
  it('<Desarrolla> deja una marca que no se ve', async () => {
    const { locals } = await pagina({ capitulo: 'ambito-y-vida' });
    expect(await dibujar('Desarrolla', { locals, props: { tema: 'vida-util' } })).toBe(
      '<span hidden data-tema="vida-util"></span>',
    );
  });

  it('<Nota> es un aparte con su título', async () => {
    const html = await dibujar('Nota', {
      props: { titulo: 'Un detalle' },
      slots: { default: '<p>Texto.</p>' },
    });
    expect(html).toBe(
      '<aside class="ed-nota" aria-label="Nota: Un detalle"> <p class="ed-nota-titulo">Un detalle</p> <p>Texto.</p> </aside>',
    );
  });
});

describe('<Editorial>', () => {
  it('pega las llamadas, lleva las fichas que hacen falta y pone un solo visor', async () => {
    const locals = {};
    const datos = { libro: libroDePrueba, terminos: 'incrustados' as const };
    await banco.abrirAlcance(locals, '/', datos);
    const llamada = await dibujar('en-linea/F', {
      locals,
      props: { id: '05-1979-mccarthy-hopl1-history-of-lisp', en: '§3' },
    });
    const hito = await dibujar('en-linea/Hito', { locals, props: { id: 'ms-1960-algol60-bnf-blocks' } });
    const html = await dibujar('Editorial', {
      locals,
      props: datos,
      slots: { default: `<p>Lisp ${llamada} y ${hito}.</p>` },
    });
    expect(html).toContain('<p>Lisp<a class="ed-f"');
    const fichas = [...html.matchAll(/<template data-ficha="([^"]+)">/gu)].map(([, clave]) => clave);
    expect(fichas).toEqual([
      'recurso:05-1979-mccarthy-hopl1-history-of-lisp',
      'hito:ms-1960-algol60-bnf-blocks',
      'termino:objeto',
      'termino:nombre',
      'termino:ambito',
      'termino:duracion-de-almacenamiento',
      'termino:vida-util',
      'recurso:05-1960-naur-backus-report-algol60',
      'recurso:07-spec-2024-wg14-c23-n3220',
      'recurso:07-spec-2023-wg21-cpp23-n4950',
      'recurso:17-2026-nvidia-cuda-programming-guide-13-5',
    ]);
    expect(html.match(/<ed-visor>/gu)).toHaveLength(1);

    const segundo = await dibujar('Editorial', { locals, props: datos, slots: { default: '<p>Más.</p>' } });
    expect(segundo).not.toContain('<ed-visor>');
    expect(segundo).not.toContain('<template');
  });

  it('detiene la construcción con todas las referencias rotas, con archivo y línea', async () => {
    const locals = {};
    const texto = 'Primera línea.\n\nUn <T id="vida-utl">vida</T> roto.';
    const datos = { libro: libroDePrueba, fuente: { archivo: 'contenido/v2/prueba.mdx', texto } };
    await banco.abrirAlcance(locals, '/libro/prueba/', datos);
    await dibujar('en-linea/T', { locals, props: { id: 'vida-utl' } });
    await expect(
      dibujar('Editorial', { locals, props: datos, url: 'https://libro.prueba/libro/prueba/' }),
    ).rejects.toThrow(
      'contenido/v2/prueba.mdx:3: <T id="vida-utl">: no hay ningún término «vida-utl». Se esperaba el identificador de un término. El más parecido es «vida-util».',
    );
  });

  it('un tema reclamado lejos de su titular se señala', async () => {
    const locals = {};
    const datos = { libro: libroDePrueba, capitulo: 'ambito-y-vida' };
    await expect(
      dibujar('Editorial', {
        locals,
        props: datos,
        slots: { default: '<h2>Uno</h2><p>Texto.</p><span hidden data-tema="vida-util"></span>' },
      }),
    ).rejects.toThrow('<Desarrolla tema="vida-util">: no va justo debajo de un titular.');
  });
});

describe('las fichas', () => {
  it('la de un término cuenta lo que el texto no dice y enlaza con sus vecinos', async () => {
    const { locals } = await pagina();
    const html = await dibujar('fichas/FichaDeTermino', { locals, props: { id: 'ambito' } });
    expect(html).toMatch(/<h2 class="ed-ficha-titulo" data-ficha-titulo tabindex="-1">\s*ámbito\s*<\/h2>/u);
    expect(html).toContain('<pre class="ed-ficha-codigo"><code>int x = 1;');
    expect(html).toContain('<summary>Por qué hace falta la palabra</summary>');
    expect(html).toContain('<summary>En C, C++, Java, Python, Rust y CUDA</summary>');
    expect(html.match(/<input type="radio" name="ed-lenguaje-ambito"/gu)).toHaveLength(6);
    expect(html).toContain(
      '<p class="ed-ficha-vinculo">Ámbito no se entiende sin <a class="ed-t" href="/glosario/nombre/" data-abre="termino:nombre" data-elemento="termino:nombre" data-senalable>nombre</a>.</p>',
    );
    expect(html).toContain('Lo construye el capítulo 2·3, <a href="/libro/ambito-y-vida/"');
    expect(html).toContain(
      'data-abre="recurso:07-spec-2024-wg14-c23-n3220" data-elemento="recurso:07-spec-2024-wg14-c23-n3220" data-lugar="§6.2.1, párr. 2 a 4"',
    );
    expect(html).not.toMatch(/\[\[|`/u);
    expect(leido(html)).not.toMatch(/\s[.,;:)»]|[(«]\s/u);
  });

  it('la de un hito dice qué resolvió, qué dejó por resolver y quién lo cuenta', async () => {
    const { locals } = await pagina();
    const html = await dibujar('fichas/FichaDeHito', { locals, props: { id: 'ms-1960-mccarthy-lisp-gc' } });
    expect(html).toContain('<p class="ed-ficha-clase">Historia, 1960</p>');
    expect(html).toContain('<dt>Qué dejó por resolver</dt>');
    expect(html).toContain('Primera implementación, 1958.');
    expect(html).toContain(
      'Lo cuenta el capítulo 3·1, <span>«Funciones y símbolos», aún sin escribir</span>.',
    );
  });

  it('el cajón ofrece el documento solo si la biblioteca está en esta máquina y es legal leerlo', async () => {
    const { locals } = await pagina();
    const html = await dibujar('cajon/FichaDeObra', { locals, props: { id: '07-spec-2024-wg14-c23-n3220' } });
    expect(html).toContain('<p class="ed-cajon-acceso-etiqueta">Borrador de norma</p>');
    expect(html).toContain(
      'href="/documentos/07_c_y_cpp_estandares_y_modelo_de_objetos/especificaciones_y_manuales/2024_wg14_c23_n3220.pdf"',
    );
    expect(html).toContain('(PDF, 759 páginas)');
    expect(html).toContain(
      '<p class="ed-cajon-cita-texto" data-cita>ISO/IEC JTC1/SC22/WG14 y JeanHeyd Meneide (Editor) (2024). ISO/IEC 9899:2024 (C23) — Final Public Working Draft N3220<span data-cita-lugar></span>. https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf</p>',
    );

    expect(leido(html)).not.toMatch(/\s[.,;:)»]|[(«]\s/u);

    const comercial = await dibujar('cajon/FichaDeObra', {
      locals,
      props: { id: 'com-1988-kernighan-ritchie-c-2ed' },
    });
    expect(comercial).toContain('Referencia comercial');
    expect(comercial).not.toContain('/documentos/');

    const instantanea = {};
    await banco.abrirAlcance(instantanea, '/', { libro: crearLibroDePrueba('instantanea') });
    const sinDocumento = await dibujar('cajon/FichaDeObra', {
      locals: instantanea,
      props: { id: '07-spec-2024-wg14-c23-n3220' },
    });
    expect(sinDocumento).not.toContain('/documentos/');
    expect(sinDocumento).toContain('Página oficial');
  });

  it('la de una clase de afirmación dice qué se puede concluir y qué no', async () => {
    const html = await dibujar('fichas/FichaDeCategoria', { props: { categoria: 'observacion' } });
    expect(html).toContain('Observación medida');
    expect(html).toContain('<h3 class="ed-ficha-subtitulo">Qué no</h3>');
  });
});
