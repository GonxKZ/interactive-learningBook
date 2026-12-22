/**
 * `<Codigo>` dibujado de verdad dentro de un capítulo: cuando más abajo se pregunta qué hace el programa, el
 * listado no puede contarlo, ni a la vista ni a quien lo escucha.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../pruebas/editorial/banco.ts';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { evidenciaDePrueba } from '../../../pruebas/visores/evidencia.ts';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import { mito } from '#dominio/conexiones/_pruebas/datos.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

const evidencia = evidenciaDePrueba();

const NULO = mito({ id: 6, contraejemplo: { ejemplo: 'muestras/violacion', paso: 'ejecutar' } });
const libro = {
  ...libroDePrueba,
  contenido: { ...libroDePrueba.contenido, mitos: new Map([[NULO.id, NULO]]) },
};

interface Listado {
  readonly ejemplo: IdEjemplo;
  readonly archivo: string;
  readonly resalta?: string;
  readonly sinDesenlace?: boolean;
}

const predice = (ejemplo: string, paso: string): string =>
  `<Predice id="q" pregunta="¿Qué hace?" ejemplo="${ejemplo}" paso="${paso}">\n</Predice>`;

/** El listado dibujado en un capítulo que lo escribe y sigue con `despues`. */
async function dibujar(listado: Listado, despues = '', antes = ''): Promise<string> {
  const { ejemplo, archivo, resalta } = listado;
  const escrito = `<Codigo ejemplo="${ejemplo}" archivo="${archivo}"${resalta === undefined ? '' : ` resalta="${resalta}"`} />`;
  const locals = {};
  await banco.abrirAlcance(locals, '/libro/prueba/', {
    libro,
    fuente: { archivo: 'contenido/v2/prueba.mdx', texto: [antes, escrito, despues].join('\n\n') },
  });
  const html = await banco.dibujar('/src/ui/evidencia/Codigo.astro', {
    locals,
    props: { ...listado, evidencia },
  });
  // La hoja de estilos va una vez por página y no dice nada del ejemplo.
  return html.replace(/<style[^]*?<\/style>/gu, '');
}

/** Lo que se lee en el pie, sin etiquetas. */
const pieDe = (html: string): string =>
  (/<footer[^>]*>(?<pie>[^]*?)<\/footer>/u.exec(html)?.groups?.['pie'] ?? '')
    .replace(/<[^>]+>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();

const nulo: Listado = { ejemplo: 'muestras/violacion', archivo: 'nulo.c' };
const medias: Listado = { ejemplo: 'muestras/rust-aviso', archivo: 'medias.rs', resalta: '3-4' };

describe('el pie de un listado', () => {
  it('sin ninguna pregunta detrás, cuenta cada paso y cómo acaba', async () => {
    const pie = pieDe(await dibujar({ ejemplo: 'muestras/aviso', archivo: 'promedio.c' }));
    expect(pie).toContain('Compilar con avisos y optimización: gcc -std=c23 -Wall -O2 -c promedio.c');
    expect(pie).toContain('funciona, con un aviso');
  });

  it('con una predicción detrás, se queda con la orden que compila', async () => {
    const fuga: Listado = { ejemplo: 'muestras/fuga', archivo: 'fuga.c' };
    expect(pieDe(await dibujar(fuga))).toContain('LeakSanitizer encuentra el fallo');
    const pie = pieDe(await dibujar(fuga, predice('muestras/fuga', 'valgrind')));
    expect(pie).toMatch(/^Orden: gcc -std=c23 -g -O0 fuga\.c -o fuga \(gcc [\d.]+\) Comprobado el [^:]*\.$/u);
  });

  it('una predicción anterior o sobre otro programa no lo calla', async () => {
    const pie = pieDe(await dibujar(nulo));
    expect(pie).toContain('Compilar:');
    const otra = predice('muestras/lista', 'ejecutar');
    expect(pieDe(await dibujar(nulo, otra, predice(nulo.ejemplo, 'ejecutar')))).toBe(pie);
  });

  it('un mito que lo usa de contraejemplo también pregunta por él', async () => {
    expect(pieDe(await dibujar(nulo, '<Mito n={6} />'))).toMatch(/^Orden: gcc -std=c23 -Wall -O0 nulo\.c/u);
    expect(pieDe(await dibujar(nulo, '<Mito n={7} />'))).toContain('Compilar:');
  });

  it('con sinDesenlace calla aunque no se vea ninguna pregunta', async () => {
    const pie = pieDe(await dibujar({ ...nulo, sinDesenlace: true }));
    expect(pie).toMatch(/^Orden: gcc -std=c23 -Wall -O0 nulo\.c -o nulo \(/u);
  });
});

describe('las líneas resaltadas de las que se queja el compilador', () => {
  const resaltadas = (html: string): readonly string[] =>
    [...html.matchAll(/<mark class="linea" data-n="(?<n>\d+)"/gu)].map(({ groups }) => groups?.['n'] ?? '');

  it('se resaltan si nadie pregunta o si se pregunta por otra cosa', async () => {
    expect(resaltadas(await dibujar(medias))).toEqual(['3', '4']);
    expect(resaltadas(await dibujar(medias, predice(medias.ejemplo, 'ejecutar')))).toEqual(['3', '4']);
  });

  it('no se resaltan si se pregunta qué dice el compilador, ni se nombran para quien escucha', async () => {
    const html = await dibujar(medias, predice(medias.ejemplo, 'compilar'));
    expect(resaltadas(html)).toEqual(['4']);
    expect(html).toContain('Se resalta la línea 4.');
    expect(resaltadas(await dibujar({ ...medias, sinDesenlace: true }))).toEqual(['4']);
  });
});

describe('lo que no se ve', () => {
  it('ninguna parte del HTML cuenta el desenlace: ni para lectores de pantalla ni al pasar por encima', async () => {
    const casos = [
      { listado: medias, paso: 'compilar' },
      { listado: { ejemplo: 'muestras/excepcion-cpp', archivo: 'turnos.cpp' }, paso: 'ejecutar' },
      { listado: { ejemplo: 'muestras/uso-tras-liberar', archivo: 'historial.c' }, paso: 'asan' },
      { listado: { ejemplo: 'muestras/cuenta-java', archivo: 'Cuenta.java' }, paso: 'compilar' },
      { listado: nulo, paso: 'ejecutar' },
    ] as const satisfies readonly { listado: Listado; paso: string }[];
    for (const { listado, paso } of casos) {
      const { manifiesto } = await evidencia.ejemplo(listado.ejemplo);
      const html = (await dibujar(listado, predice(listado.ejemplo, paso)))
        // El código es lo que se pregunta, y no depende del componente.
        .replace(/<pre[^]*?<\/pre>/gu, '')
        .replace(/<template[^]*?<\/template>/gu, '');
      expect(html).toContain('Orden:');
      expect(html).not.toContain('title=');
      for (const dicho of [
        manifiesto.titulo,
        ...manifiesto.pasos.map(({ titulo }) => `${titulo}:`),
        'SIGSEGV',
        'SIGABRT',
        'encuentra el fallo',
        'a propósito',
        'con un aviso',
        'termina con',
        '&& ./',
      ]) {
        expect(html, `${listado.ejemplo}: «${dicho}»`).not.toContain(dicho);
      }
    }
  });
});
