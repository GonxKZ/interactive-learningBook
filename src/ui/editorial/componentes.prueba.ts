/**
 * Cada componente editorial, dibujado de verdad. Lo que comprueba cada uno está probado aparte, en
 * `comprobaciones.prueba.ts`; aquí se mira el HTML que deja en la página.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco, Dibujo } from '../../../pruebas/editorial/banco.ts';
import { evidenciaDePrueba } from '../../../pruebas/editorial/evidencia.ts';
import { crearLibroDePrueba, libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { evidenciaDelRepositorio } from '../../../pruebas/editorial/mito.ts';
import type { FilaExplicada, TablaExplicada } from '#dominio/explicaciones/tabla.ts';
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

/** El texto que se lee, sin etiquetas, ni código, ni hojas, ni lo oculto: para buscar espacios que sobran. */
const leido = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>/gu, ' ')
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
    const primera = await citar('04-especificacion-2024-wg14-c23-n3220', '§6.2.4');
    await citar('07-spec-2023-wg21-cpp23-n4950', '§6.7.3');
    const otraVez = await citar('04-especificacion-2024-wg14-c23-n3220', '§6.2.1');
    expect(primera).toBe(
      '<a class="ed-f" href="/biblioteca/04-especificacion-2024-wg14-c23-n3220/" data-abre="recurso:04-especificacion-2024-wg14-c23-n3220" data-elemento="recurso:04-especificacion-2024-wg14-c23-n3220" data-lugar="§6.2.4" data-senalable><sup aria-hidden="true">1</sup><span class="ed-oculto"> (fuente 1: ISO/IEC 9899:2024 Working Draft N3220 (C23 Final Draft), §6.2.4)</span><span class="ed-f-impresa" aria-hidden="true">[1, §6.2.4]</span></a>',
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
      '<span class="ed-epi" data-epi="abi"><span class="ed-epi-texto ed-epi-abi">El primer argumento va en </span><span class="ed-junto"><span class="ed-epi-texto ed-epi-abi">rdi.</span><button type="button" class="ed-epi-marca" data-abre="categoria:abi" data-auditoria="permite-blanco-pequeno: etiqueta dentro de una frase limitada por la interlínea" disabled><span class="ed-oculto">Clase de afirmación: </span>ABI</button></span></span>',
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

  it('los títulos y los lugares de cita entienden el código y la cursiva', async () => {
    const { locals } = await pagina();
    const nota = await dibujar('Nota', { props: { titulo: 'Al `recibir` le falta *algo*' } });
    expect(nota).toContain('aria-label="Nota: Al recibir le falta algo"');
    expect(leido(nota)).toContain('Al recibir le falta algo');
    expect(nota).toContain('<code>recibir</code>');
    const cita = (en: string) =>
      dibujar('en-linea/F', { locals, props: { id: '04-especificacion-2024-wg14-c23-n3220', en } });
    expect(await cita('§3.9, `-Wall`')).toContain('data-lugar="§3.9, -Wall"');
    // El código corto va envuelto para que no se parta entre dos renglones.
    expect(await cita('§3.9, `-Wall`')).toContain(
      '[1, §3.9, <span class="entero"><code>-Wall</code></span>]',
    );
    // Lo que se copia de la obra puede llevar signos que no son marcas.
    expect(await cita('p. 17, [K65]')).toContain('[1, p. 17, [K65]]');
  });

  it('<Nota> es un aparte con su título, al margen si es corta', async () => {
    const nota = (texto: string) =>
      dibujar('Nota', { props: { titulo: 'Un detalle' }, slots: { default: texto } });
    expect(await nota('<p>Texto.</p>')).toBe(
      '<aside class="ed-nota" data-hueco="margen" aria-label="Nota: Un detalle"> <p class="ed-nota-titulo"> Un detalle </p> <p>Texto.</p> </aside>',
    );
    expect(await nota('<pre>int x;</pre>')).not.toContain('data-hueco');
  });
});

describe('<Predice>', () => {
  /** Lo que haría MDX: cada `<Opcion>` y la `<Respuesta>` se dibujan dentro de la predicción. */
  async function predecir(locals: object, props: Record<string, unknown>, piezas: readonly Pieza[]) {
    const marcas = [];
    for (const { componente, props: suyas = {}, texto } of piezas) {
      marcas.push(await dibujar(componente, { locals, props: suyas, slots: { default: texto } }));
    }
    return dibujar('Predice', { locals, props, slots: { default: `\n${marcas.join('\n')}\n` } });
  }
  interface Pieza {
    componente: 'Opcion' | 'Respuesta';
    props?: Record<string, unknown>;
    texto: string;
  }
  const goto: readonly Pieza[] = [
    { componente: 'Opcion', texto: 'Desde su línea' },
    { componente: 'Opcion', props: { correcta: true }, texto: '<p>Desde toda la <code>función</code></p>' },
    { componente: 'Respuesta', texto: 'Las etiquetas tienen ámbito de función.' },
  ];

  it('dibuja un botón por opción y una respuesta que se abre a mano, con la buena dicha', async () => {
    const { locals, alcance } = await pagina({ capitulo: 'ambito-y-vida' });
    const dibujado = await predecir(
      locals,
      { id: 'goto', pregunta: '¿Hasta dónde llega un [[ambito]]?' },
      goto,
    );
    const html = dibujado.replace(/>\s+</gu, '><');
    expect(html).toContain(
      '<div class="ed-predice" role="group" id="prediccion-goto" data-elemento="prediccion:ambito-y-vida/goto" aria-labelledby="prediccion-goto-pregunta">',
    );
    expect(html).toContain('href="/glosario/ambito/"');
    // MDX mete en un párrafo la opción escrita en varias líneas: dentro de un botón no puede ir.
    const opciones = html.matchAll(
      /<button type="button" class="ed-marcable ed-apuesta-opcion" aria-pressed="false" data-acierta="(\w+)" disabled><svg[\s\S]*?<\/svg><span class="ed-apuesta-opcion-texto">([\s\S]*?)<\/span><\/button>/gu,
    );
    expect([...opciones].map(([, acierta, texto]) => [acierta, texto?.trim()])).toEqual([
      ['false', 'Desde su línea'],
      ['true', 'Desde toda la <code>función</code>'],
    ]);
    expect(html).toContain('<summary class="ed-solapa-lengueta">La respuesta</summary>');
    expect(html).toContain('<p class="ed-predice-buena">Acierta «Desde toda la <code>función</code>».</p>');
    expect(html).toContain('<p>Las etiquetas tienen ámbito de función.</p>');
    expect(html).not.toContain('\u2063');
    expect(alcance.informe()).toBeNull();
  });

  it('con resultados guardados, acierta la opción cuya salida aparece entera en lo que escribió el paso', async () => {
    const { locals, alcance } = await pagina({ capitulo: 'ambito-y-vida', evidencia: evidenciaDePrueba });
    const html = await banco.dibujar('/pruebas/editorial/PrediccionDeEco.astro', { locals });
    expect([...html.matchAll(/data-acierta="(\w+)"/gu)].map(([, valor]) => valor)).toEqual(['false', 'true']);
    expect(html).toContain('Acierta «intentos 98».');
    expect(alcance.informe()).toBeNull();
  });

  it('sin resultados no marca ninguna, y sin <Editorial> saca el capítulo de la dirección', async () => {
    const html = await banco.dibujar('/pruebas/editorial/PrediccionDeEco.astro', {
      url: 'https://libro.prueba/libro/procesos/',
    });
    expect(html).toContain('data-elemento="prediccion:procesos/eco"');
    expect(html).not.toContain('data-acierta');
    expect(html).not.toContain('ed-predice-buena');
    expect(html).toContain('<p>La segunda línea dice 98.</p>');
  });

  it('lo que falta llega al informe de la página', async () => {
    const { locals, alcance } = await pagina({ capitulo: 'ambito-y-vida' });
    await predecir(locals, { id: 'sola', pregunta: '¿Y?' }, goto.slice(0, 2));
    expect(alcance.informe()).toContain('<Predice id="sola">: no tiene <Respuesta>.');
  });
});

describe('<Ejercicio>', () => {
  async function plantear(
    locals: object,
    props: Record<string, unknown>,
    piezas: readonly ['Pista' | 'Solucion', string][],
    url?: string,
  ) {
    const marcas = [];
    for (const [componente, texto] of piezas) {
      marcas.push(await dibujar(componente, { locals, slots: { default: texto } }));
    }
    const slots = { default: `<p>¿Cuántos hay?</p>\n${marcas.join('\n')}\n` };
    const html = await dibujar('Ejercicio', { locals, props, slots, ...(url !== undefined && { url }) });
    return html.replace(/>\s+/gu, '>').replace(/\s+</gu, '<');
  }
  const props = { id: 'cuenta', titulo: 'Cuenta los objetos', tipo: 'lapiz' };

  it('pone el enunciado, el sitio para la respuesta, las pistas numeradas y la solución, en ese orden', async () => {
    const { locals, alcance } = await pagina({ capitulo: 'ambito-y-vida' });
    const html = await plantear(locals, props, [
      ['Pista', '<p>Las llamadas.</p>'],
      ['Pista', 'Falta una.'],
      ['Solucion', '<p>Cuatro.</p>'],
    ]);
    expect(html).toContain(
      '<div class="ed-ejercicio" role="group" id="ejercicio-cuenta" data-elemento="ejercicio:ambito-y-vida/cuenta" data-tipo="lapiz" aria-labelledby="ejercicio-cuenta-titulo">',
    );
    expect(html).toContain(
      '<h3 class="ed-ejercicio-titulo" id="ejercicio-cuenta-titulo">Cuenta los objetos</h3>',
    );
    const partes = [
      'Con lápiz y papel',
      '<p>¿Cuántos hay?</p>',
      '<textarea',
      '<summary class="ed-solapa-lengueta">Pista 1</summary><div class="ed-solapa-dentro"><div class="ed-tramo"><p>Las llamadas.</p>',
      '<summary class="ed-solapa-lengueta">Pista 2</summary><div class="ed-solapa-dentro"><div class="ed-tramo"><p>Falta una.</p>',
      '<summary class="ed-solapa-lengueta">La solución</summary><div class="ed-solapa-dentro"><div class="ed-tramo"><p>Cuatro.</p>',
      '¿Te había salido?',
    ].map((parte) => html.indexOf(parte));
    expect(partes).not.toContain(-1);
    expect(partes).toEqual([...partes].sort((a, b) => a - b));
    expect(html).not.toContain('<details open');
    expect(html).not.toContain('\u2063');
    expect(alcance.informe()).toBeNull();
  });

  it('sin <Editorial> saca el capítulo de la dirección', async () => {
    const url = 'https://libro.prueba/libro/procesos/';
    const html = await plantear({}, props, [['Solucion', 'Cuatro.']], url);
    expect(html).toContain('data-elemento="ejercicio:procesos/cuenta"');
  });

  it('lo que falta llega al informe de la página', async () => {
    const { locals, alcance } = await pagina({ capitulo: 'ambito-y-vida' });
    await plantear(locals, props, [['Pista', 'Falta una.']]);
    expect(alcance.informe()).toContain('<Ejercicio id="cuenta">: no tiene <Solucion>.');
  });
});

describe('<Cronologia>', () => {
  it('pone cada hito con su año y su enlace, del más antiguo al más reciente', async () => {
    const { locals, alcance } = await pagina();
    const hitos = ['ms-1960-mccarthy-lisp-gc', 'ms-1960-algol60-bnf-blocks'];
    const html = await dibujar('Cronologia', { locals, props: { hitos } });
    expect(alcance.informe()).toBeNull();
    expect(alcance.pendientes().toSorted()).toEqual(hitos.map((id) => `hito:${id}`).toSorted());
    expect(html).toContain('aria-label="Cronología de 1956 a 1960"');
    expect(html.match(/<li class="ed-crono-fila">/gu)).toHaveLength(2);
    // Con dos fechas distintas se ve cuánto tardó la idea en funcionar, y la clave dice qué es cada marca.
    expect(leido(html)).toContain('1956, se inventa; 1958, funciona por primera vez');
    expect(html.match(/data-momento="invencion"/gu)).toHaveLength(2);
    expect(html).toContain('ed-crono-tramo');
  });

  it('sin ningún hito que exista no pinta nada y lo dice', async () => {
    const { locals, alcance } = await pagina();
    expect(await dibujar('Cronologia', { locals, props: { hitos: ['ms-nada'] } })).not.toContain('<figure');
    expect(alcance.informe()).toContain('no hay ningún hito «ms-nada»');
  });
});

describe('<Mito>', () => {
  const dibujarMito = (locals: object, n = 10) => dibujar('Mito', { locals, props: { n } });

  it('pone la creencia, el programa, las opciones y lo que pasó, en ese orden', async () => {
    const { locals, alcance } = await pagina({
      capitulo: 'ambito-y-vida',
      evidencia: evidenciaDelRepositorio,
    });
    const html = await dibujarMito(locals);
    expect(alcance.informe()).toBeNull();
    expect(html).toContain('<ed-mito data-mito="10">');
    expect(html).toContain('id="mito-10" data-elemento="mito:10"');
    expect(html).toContain('<a href="/mitos/10/">Mito 10</a>');
    const orden = [
      'En Java los objetos se pasan por referencia',
      'Le das un objeto a un método',
      'Paso.java',
      '¿Qué imprime',
      'Lo que hace el programa',
      'Terminó con el código 0',
      'el valor de saludo se copia',
      'Java copia siempre el valor',
      'Cambiar el objeto y cambiar la variable',
      '§8.4.1',
    ].map((trozo) => leido(html).indexOf(trozo));
    expect(orden).not.toContain(-1);
    expect(orden).toEqual(orden.toSorted((a, b) => a - b));
    expect([...html.matchAll(/data-acierta="(\w+)"/gu)].map(([, acierta]) => acierta)).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(leido(html)).not.toMatch(/ [.,;:]/u);
  });

  it('sin resultados no marca ninguna opción ni enseña salidas', async () => {
    const { locals, alcance } = await pagina({ capitulo: 'ambito-y-vida' });
    const html = await dibujarMito(locals);
    expect(alcance.informe()).toBeNull();
    expect(html).not.toContain('data-acierta');
    expect(html).not.toContain('<figure');
  });

  it('un número que no existe llega al informe y deja el sitio con su ancla', async () => {
    const { locals, alcance } = await pagina({ capitulo: 'ambito-y-vida' });
    expect(await dibujarMito(locals, 7)).toContain('id="mito-7"');
    expect(alcance.informe()).toContain('<Mito n="7">: no hay ningún mito 7.');
  });
});

describe('<Comparativa>', () => {
  const tabla = (columnas: readonly string[]) =>
    `<table><thead><tr>${columnas.map((nombre) => `<th>${nombre}</th>`).join('')}</tr></thead><tbody><tr>${columnas.map(() => '<td>x</td>').join('')}</tr></tbody></table>`;

  it('pone la tabla en un marco que se desplaza solo, con nombre para quien no la ve', async () => {
    const html = await dibujar('Comparativa', {
      props: { titulo: 'Quién decide' },
      slots: { default: tabla(['Lenguaje', 'Quién']) },
    });
    expect(html).toContain('<figcaption class="ed-comparativa-titulo"> Quién decide </figcaption>');
    expect(html).toContain(
      '<div class="ed-comparativa-marco" role="region" aria-label="Quién decide" tabindex="0"><table>',
    );
    expect(html).not.toContain('data-diferencias');
  });

  it('con dos columnas de datos o más ofrece quitar las filas iguales, oculto hasta que haya JavaScript', async () => {
    const html = await dibujar('Comparativa', {
      props: { titulo: 'Cuatro lenguajes' },
      slots: { default: tabla(['', 'C', 'Java']) },
    });
    expect(html).toMatch(
      /<button type="button" class="ed-comparativa-diferencias" aria-pressed="false" data-diferencias hidden>\s*Solo las diferencias\s*<\/button>/u,
    );
  });

  it('la primera celda de cada fila pasa a ser su cabecera, que en Markdown no se puede escribir', async () => {
    const html = await dibujar('Comparativa', {
      props: { titulo: 'Quién decide' },
      slots: {
        default:
          '<table><thead><tr><th>Lenguaje</th><th align="right">Año</th></tr></thead><tbody><tr><td>C</td><td align="right">1972</td></tr><tr>\n<td align="left">Java</td><td align="right">1995</td></tr></tbody></table>',
      },
    });
    expect(html).toContain('<tbody><tr><th scope="row">C</th><td align="right">1972</td></tr>');
    expect(html).toContain('<tr>\n<th scope="row" align="left">Java</th>');
    expect(html).toContain('<thead><tr><th>Lenguaje</th><th align="right">Año</th></tr></thead>');

    // La esquina vacía no es la cabecera de nada.
    const conEsquina = await dibujar('Comparativa', {
      props: { titulo: 'Tipos' },
      slots: { default: tabla(['', 'C', 'Java']) },
    });
    expect(conEsquina).toContain('<thead><tr><td></td><th>C</th><th>Java</th></tr></thead>');
  });

  it('una tabla mal escrita llega al informe de la página', async () => {
    const { locals, alcance } = await pagina();
    await dibujar('Comparativa', {
      locals,
      props: { titulo: 'Rota' },
      slots: { default: '<p>| a | b |</p>' },
    });
    expect(alcance.informe()).toContain('<Comparativa titulo="Rota">: no tiene ninguna tabla.');
  });

  describe('con id', () => {
    const fila = (id: string, rotulo: string, con: string): FilaExplicada => ({
      id,
      rotulo,
      causa: 'Por el `reloj`.',
      cuando: 'Siempre.',
      casos: [
        { cuando: 'Un caso', pasa: 'Lo mismo.', visto: { ejemplo: 'ambito-y-vida/x', linea: ' sale 1 ' } },
      ],
      relaciones: [{ con, explicacion: 'Van juntas.' }],
      celdas: [{ columna: 'Quién', causa: 'Porque le toca.' }],
    });
    const tocable: TablaExplicada = {
      id: 'tab-x',
      filas: [
        { ...fila('c', 'C', 'java'), despues: ['Primero.', 'Luego.'], sinEllo: 'Nada.' },
        fila('java', 'Java', 'c'),
      ],
    };
    const impresa =
      '<table><thead><tr><th>Lenguaje</th><th>Quién</th></tr></thead><tbody><tr><td>C</td><td>x</td></tr><tr><td>Java</td><td>y</td></tr></tbody></table>';
    const conPapeles = async (escrita: string) => {
      const { locals, alcance } = await pagina({ capitulo: 'ambito-y-vida' });
      const html = await dibujar('Comparativa', {
        locals,
        props: { id: 'tab-x', titulo: 'Quién', explicadas: new Map([['tab-x', tocable]]) },
        slots: { default: escrita },
      });
      return { html, alcance };
    };

    it('cada fila es un botón que abre su papel, que ya está en la página y detrás de la tabla', async () => {
      const { html, alcance } = await conPapeles(impresa);
      expect(alcance.informe()).toBeNull();
      expect(html).toContain('<button type="button" class="ed-toca" popovertarget="tab-x--c">C</button>');
      expect([...html.matchAll(/<div popover[^>]* id="([^"]+)"/gu)].map(([, id]) => id)).toEqual([
        ...['tab-x--c', 'tab-x--c--1'],
        ...['tab-x--java', 'tab-x--java--1'],
      ]);
      expect(html.indexOf('</table>')).toBeLessThan(html.indexOf('<div popover'));
    });

    it('solo el papel de una celda dice que lo es', async () => {
      const { html } = await conPapeles(impresa);
      const deCelda = [...html.matchAll(/<div popover[^>]*>/gu)].map(([papel]) =>
        papel.includes('data-de-celda'),
      );
      expect(deCelda).toEqual([false, true, false, true]);
    });

    it('un papel que solo tiene la causa no enseña títulos vacíos', async () => {
      const { html } = await conPapeles(impresa);
      expect(leido(html.slice(html.lastIndexOf('<div popover'))).trim()).toBe('Java: Quién Porque le toca.');
    });

    it('el papel cuenta la causa, el momento, lo que sigue, los casos y las relaciones, sin espacios de más', async () => {
      const { html } = await conPapeles(impresa);
      const primero = html.indexOf('<div popover');
      const papel = leido(html.slice(primero, html.indexOf('<div popover', primero + 1)));
      expect(papel.trim()).toBe(
        'C Por el reloj. Cuándo pasa. Siempre. Qué pasa después. Primero. Luego. Sin ello. Nada. Un caso. Un caso Lo mismo. sale 1 Con qué se relaciona. Java. Van juntas.',
      );
      expect(html).toContain('<button type="button" class="ed-papel-enlace" popovertarget="tab-x--java">');
    });

    it('si la tabla impresa ha cambiado, llega al informe de la página', async () => {
      const { alcance } = await conPapeles(impresa.replace('Java', 'Rust'));
      expect(alcance.informe()).toContain('la fila «Rust» está impresa y no se explica');
    });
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
      'recurso:04-especificacion-2024-wg14-c23-n3220',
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

  it('en un borrador, las referencias rotas se listan encima del texto y la página se dibuja', async () => {
    const locals = {};
    const datos = { libro: libroDePrueba, borrador: true };
    await banco.abrirAlcance(locals, '/libro/prueba/', datos);
    const llamada = await dibujar('en-linea/T', { locals, props: { id: 'vida-utl' } });
    const html = await dibujar('Editorial', {
      locals,
      props: datos,
      slots: { default: `<p>${llamada}</p>` },
    });
    expect(html).toMatch(/<pre class="ed-borrador">La página [^<]* no se puede construir[^<]*vida-utl/u);
    expect(html).toContain('<p><a class="ed-t"');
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
      'data-abre="recurso:04-especificacion-2024-wg14-c23-n3220" data-elemento="recurso:04-especificacion-2024-wg14-c23-n3220" data-lugar="§6.2.1, párr. 2 a 4"',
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
    const html = await dibujar('cajon/FichaDeObra', {
      locals,
      props: { id: '04-especificacion-2024-wg14-c23-n3220' },
    });
    expect(html).toContain('<p class="ed-cajon-acceso-etiqueta">Borrador de norma</p>');
    expect(html).toContain(
      'href="/documentos/04_ontologia_y_gestion_de_memoria/especificaciones_y_manuales/2024_wg14_n3220_c23_final_working_draft.pdf"',
    );
    expect(html).toContain('(PDF, 759 páginas)');
    expect(html).toContain(
      '<p class="ed-cajon-cita-texto" data-cita>ISO/IEC JTC1/SC22/WG14 (2024). ISO/IEC 9899:2024 Working Draft N3220 (C23 Final Draft)<span data-cita-lugar></span>. https://www.open-std.org/jtc1/sc22/wg14/www/docs/n3220.pdf</p>',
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
      props: { id: '04-especificacion-2024-wg14-c23-n3220' },
    });
    expect(sinDocumento).not.toContain('/documentos/');
    expect(sinDocumento).toContain('Página oficial');
  });

  it('el cajón de una obra añadida dice que no está descargada, y no ofrece ningún documento', async () => {
    const id = '04-especificacion-2024-wg14-c23-n3220';
    const libro = crearLibroDePrueba();
    const obra = libro.biblioteca.recursos.get(id);
    if (obra === undefined) throw new Error('Falta la obra de prueba');
    const anadida = { edicion: 'borrador N3220', abierta: '2026-12-22', capitulos: [] };
    const recursos = new Map([[id, { ...obra, archivo: null, anadida }]]);
    const locals = {};
    await banco.abrirAlcance(locals, '/', {
      libro: { ...libro, biblioteca: { ...libro.biblioteca, recursos } },
    });
    const html = await dibujar('cajon/FichaDeObra', { locals, props: { id } });
    expect(leido(html)).toContain(
      'No está descargada: se consulta en su sitio. Edición: borrador N3220. La abrimos el 22 de diciembre de 2026.',
    );
    expect(html).toContain('Página oficial');
    expect(html).not.toContain('/documentos/');
  });

  it('la de una clase de afirmación dice qué se puede concluir y qué no', async () => {
    const html = await dibujar('fichas/FichaDeCategoria', { props: { categoria: 'observacion' } });
    expect(html).toContain('Observación medida');
    expect(html).toContain('<h3 class="ed-ficha-subtitulo">Qué no</h3>');
  });
});
