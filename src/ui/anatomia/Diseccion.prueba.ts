/** `<Diseccion>` dibujada de verdad, dentro de un capítulo y en su propia página. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../pruebas/editorial/banco.ts';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { disecciones, diseccionesPrevistas } from './disecciones.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

const RUTA = '/src/ui/anatomia/Diseccion.astro';
const url = 'https://libro.prueba/libro/uno/';
const [obra] = libroDePrueba.biblioteca.recursos.values();
if (obra === undefined) throw new Error('El libro de prueba no tiene obras');

/** Un libro en el que la obra que cita la disección existe y se llama «La norma». */
const libro = {
  ...libroDePrueba,
  biblioteca: {
    ...libroDePrueba.biblioteca,
    recursos: new Map([
      [
        '04-especificacion-2024-wg14-c23-n3220',
        { ...obra, id: '04-especificacion-2024-wg14-c23-n3220', titulo: 'La norma' },
      ],
    ]),
  },
};

async function enCapitulo(id: string) {
  const locals = {};
  const fuente = { archivo: 'contenido/v1/uno.mdx', texto: `Una frase.\n\n<Diseccion id="${id}" />` };
  const alcance = await banco.abrirAlcance(locals, '/libro/uno/', { libro, fuente });
  const html = await banco.dibujar(RUTA, { locals, props: { id }, url });
  return { html, informe: alcance.informe(), pendientes: alcance.pendientes() };
}

describe('<Diseccion>', () => {
  it('imprime el programa con sus llaves, sus recorridos y la nota de cada pieza', async () => {
    const { html, informe } = await enCapitulo('dis-bucle-de-euclides');
    expect(informe).toBeNull();
    expect(html.match(/<li class="papelito"/gu)).toHaveLength(21);
    expect(html.match(/class="llave"/gu)).toHaveLength(1);
    expect(html.match(/class="parada"/gu)).toHaveLength(10);
    const codigo = /<code[^>]*role|<pre[^>]*>(.*?)<\/pre>/su.exec(html)?.[1] ?? '';
    expect(codigo.replace(/<[^>]+>/gu, '')).toContain('while (b != 0) {\n  printf(&quot;a = %d');
  });

  it('nombra la obra por su título y nunca por su identificador', async () => {
    const { html, pendientes } = await enCapitulo('dis-bucle-de-euclides');
    const texto = html.replace(/<(?:style|script)\b.*?<\/(?:style|script)>/gsu, '').replace(/<[^>]+>/gu, '');
    expect(texto).toMatch(/La norma\s*, §6\.8\.6\.2/u);
    expect(texto).not.toMatch(/n3220|dis-bucle/u);
    expect(html.replace(/<(?:style|script)\b.*?<\/(?:style|script)>/gsu, '')).not.toContain('`');
    expect(pendientes).toContain('recurso:04-especificacion-2024-wg14-c23-n3220');
  });

  it('sin el libro delante, dice de qué clase es lo que cuenta y se calla la obra', async () => {
    const html = await banco.dibujar(RUTA, { props: { id: 'dis-static', modo: 'pagina' } });
    expect(html).toContain('Norma ISO / Especificación');
    expect(html.replace(/<[^>]+>/gu, '')).not.toContain('wg14');
    expect(html).toContain('.tk-clave');
  });

  const sinHacer = diseccionesPrevistas.find((id) => !disecciones.has(id));
  it.skipIf(sinHacer === undefined)('prevista en el plan y sin hacer, deja su sitio', async () => {
    const { html, informe } = await enCapitulo(sinHacer ?? '');
    expect(informe).toBeNull();
    expect(html).toContain('Aquí irá un programa para tocar pieza a pieza');
    expect(html).not.toContain('<script');
  });

  it('si no está ni en el plan, dice el archivo, la línea y la más parecida', async () => {
    const { informe } = await enCapitulo('dis-statik');
    expect(informe).toContain('contenido/v1/uno.mdx:3: <Diseccion id="dis-statik">');
    expect(informe).toContain('El más parecido es «dis-static».');
    await expect(banco.dibujar(RUTA, { props: { id: 'dis-statik' }, url })).rejects.toThrow(
      '<Diseccion id="dis-statik">',
    );
  });

  it('dos veces en la misma página, cada una con sus identificadores', async () => {
    const locals = {};
    const dibujar = () => banco.dibujar(RUTA, { locals, props: { id: 'dis-static' }, url });
    const html = `${await dibujar()}${await dibujar()}`;
    const ids = [...html.matchAll(/ id="([^"]+)"/gu)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
