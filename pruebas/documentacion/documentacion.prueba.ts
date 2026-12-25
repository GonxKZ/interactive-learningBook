/**
 * La documentación se comprueba como el libro: lo que nombra tiene que existir. Una guía que manda a un archivo que ya
 * no está, o a una orden que se llama de otra manera, hace perder más tiempo que no tener guía.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { dibujarTodos, leerDiagramas } from '#herramientas/diagramas/generar.ts';

const PROYECTO = fileURLToPath(new URL('../../', import.meta.url));

function documentosEn(carpeta: string): readonly string[] {
  return readdirSync(join(PROYECTO, carpeta), { recursive: true, encoding: 'utf8' })
    .filter((archivo) => archivo.endsWith('.md'))
    .map((archivo) => join(carpeta, archivo));
}
const DOCUMENTOS = ['README.md', 'CONTRIBUTING.md', 'ESTADO_WEB.md', ...documentosEn('docs')].sort();
const leer = (archivo: string): string => readFileSync(join(PROYECTO, archivo), 'utf8');

/** El texto sin los bloques de código, que tienen sus propias reglas. */
const sinBloques = (texto: string): string =>
  texto.replaceAll(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[ \t]*$/gmu, '');
const sinCodigo = (texto: string): string => sinBloques(texto).replaceAll(/`[^`\n]*`/gu, '`·`');

/** El ancla que GitHub le pone a un titular. */
const anclaDe = (titular: string): string =>
  titular
    .replaceAll(/\[([^\]]*)\]\([^)]*\)/gu, '$1')
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replaceAll(/\s/gu, '-');
const anclasDe = (archivo: string): ReadonlySet<string> =>
  new Set(
    Array.from(sinBloques(leer(archivo)).matchAll(/^#{1,6}\s+(.+)$/gmu), ([, titular = '']) =>
      anclaDe(titular),
    ),
  );

/** Los enlaces y las imágenes de un documento, también los que van en HTML. */
function destinosDe(archivo: string): readonly string[] {
  const texto = sinCodigo(leer(archivo));
  return [
    ...Array.from(texto.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/gu), ([, destino = '']) => destino),
    ...Array.from(texto.matchAll(/(?:src|srcset|href)="([^"]+)"/gu), ([, destino = '']) => destino),
  ];
}

/** Lo que va entre acentos graves y parece una ruta de este proyecto. */
function rutasDe(archivo: string): readonly string[] {
  const enLinea = Array.from(sinBloques(leer(archivo)).matchAll(/`([^`\n]+)`/gu), ([, dicho = '']) => dicho);
  return enLinea.filter((dicho) =>
    /^(?:src|contenido|herramientas|pruebas|datos|docs|servidor|integraciones|ejemplos|rayosx|public)\/[\p{L}\p{N}_./-]*$/u.test(
      dicho,
    ),
  );
}

const { scripts } = z
  .object({ scripts: z.record(z.string(), z.string()) })
  .parse(JSON.parse(leer('package.json')));
/** Lo que entiende pnpm sin que haga falta declararlo: lo suyo, y los programas que trae cada dependencia. */
const DE_PNPM = new Set([
  'install',
  'exec',
  'add',
  'dlx',
  ...readdirSync(join(PROYECTO, 'node_modules/.bin')),
]);
/** Solo lo que va en letra de código: «con pnpm y Node» no manda escribir nada. */
const codigoDe = (texto: string): string =>
  Array.from(
    texto.matchAll(/^([ \t]*)(`{3,})[^\n]*\n[\s\S]*?^\1\2[ \t]*$|`[^`\n]+`/gmu),
    ([trozo]) => trozo,
  ).join('\n');
/** Parecen números y son nombres: una norma, una asignatura, un procesador, la versión de una letra. */
const SON_NOMBRES = /\bISO(?:\/IEC)? \d+|\b6\.172\b|\b80386\b|\b(?:Charis|Archivo) \d\.\d+/gu;
/** Lo que se cita de otro se deja como lo escribió. */
const CITAS = /^>.*$/gmu;

const DIAGRAMAS = await leerDiagramas();
/** Lo que cuenta cada diagrama, como se escribe en el texto alternativo de una imagen. */
const CUENTAN = new Map(
  DIAGRAMAS.map(({ id, cuenta }) => [id, cuenta.replaceAll('"', '&quot;').replaceAll('`', '')]),
);

describe('la documentación', () => {
  it.each(DOCUMENTOS)('%s: cada enlace lleva a algo que existe', (archivo) => {
    const rotos = destinosDe(archivo).filter((destino) => {
      if (/^(?:https?:|mailto:)/u.test(destino)) return false;
      const [ruta = '', ancla] = destino.split('#');
      const lugar = ruta === '' ? archivo : relative(PROYECTO, resolve(PROYECTO, dirname(archivo), ruta));
      if (!existsSync(join(PROYECTO, lugar))) return true;
      return ancla !== undefined && lugar.endsWith('.md') && !anclasDe(lugar).has(decodeURIComponent(ancla));
    });
    expect(rotos).toEqual([]);
  });

  it.each(DOCUMENTOS)('%s: cada archivo que nombra está en su sitio', (archivo) => {
    expect(rutasDe(archivo).filter((ruta) => !existsSync(join(PROYECTO, ruta)))).toEqual([]);
  });

  it.each(DOCUMENTOS)('%s: cada orden que manda escribir funciona', (archivo) => {
    const ordenes = Array.from(
      codigoDe(leer(archivo)).matchAll(/\bpnpm (?:run )?([a-z][a-z:-]*)/gu),
      ([, orden = '']) => orden,
    );
    expect(ordenes.filter((orden) => !DE_PNPM.has(orden) && !(orden in scripts))).toEqual([]);
  });

  it.each(DOCUMENTOS)('%s: cada trabajo de GitHub que manda lanzar existe, con sus opciones', (archivo) => {
    const lanzados = Array.from(
      codigoDe(leer(archivo)).matchAll(/gh workflow run (\S+)([^\n`]*)/gu),
      ([, trabajo = '', resto = '']) => ({
        trabajo,
        opciones: Array.from(resto.matchAll(/ -f ([a-z]+)=/gu), ([, opcion = '']) => opcion),
      }),
    );
    const malos = lanzados.filter(({ trabajo, opciones }) => {
      const donde = `.github/workflows/${trabajo}`;
      if (!existsSync(join(PROYECTO, donde))) return true;
      const entradas = /\n {4}inputs:\n((?: {6}.*\n)+)/u.exec(leer(donde))?.[1] ?? '';
      return opciones.some((opcion) => !entradas.includes(`      ${opcion}:\n`));
    });
    expect(malos).toEqual([]);
  });

  it.each(DOCUMENTOS)('%s: los números se escriben como en el libro', (archivo) => {
    const texto = sinCodigo(leer(archivo))
      .replaceAll(/\]\([^)]*\)|(?:src|srcset|href)="[^"]*"/gu, ']')
      .replaceAll(CITAS, '')
      .replaceAll(SON_NOMBRES, '');
    // Cuatro cifras van juntas. Desde cinco, de tres en tres con un espacio fino; el punto no separa nunca.
    expect(texto.match(/(?<![\d.,\p{L}-])\d{1,3}(?:\.\d{3})+(?![\d.,]*\d)/gu) ?? []).toEqual([]);
    expect(texto.match(/(?<![\d.,#/\p{L}-])\d{5,}(?![\d\p{L}/-])/gu) ?? []).toEqual([]);
  });

  it.each(DOCUMENTOS)(
    '%s: cada imagen se describe para quien no la ve, y un diagrama, con sus palabras',
    (archivo) => {
      const imagenes = Array.from(
        sinCodigo(leer(archivo)).matchAll(/<img\s+src="([^"]+)"\s+alt="([^"]*)"/gu),
        ([, ruta = '', dicho = '']) => ({ cual: basename(ruta, '.svg'), dicho }),
      );
      const otras = imagenes.filter(
        ({ cual, dicho }) => dicho !== (CUENTAN.get(cual) ?? dicho) || dicho === '',
      );
      expect(otras).toEqual([]);
    },
  );

  it('cada diagrama guardado es el que sale hoy de su descripción (si no, `pnpm diagramas`)', async () => {
    const dibujados = await dibujarTodos(DIAGRAMAS);
    const guardados = readdirSync(join(PROYECTO, 'docs/diagramas'));
    expect(guardados.toSorted()).toEqual([...dibujados.keys()].sort());
    expect(guardados.filter((cual) => leer(`docs/diagramas/${cual}`) !== dibujados.get(cual))).toEqual([]);
  }, 60_000);

  it('cada diagrama se usa en algún documento', () => {
    const usados = new Set(DOCUMENTOS.flatMap(destinosDe).map((destino) => basename(destino)));
    expect(readdirSync(join(PROYECTO, 'docs/diagramas')).filter((archivo) => !usados.has(archivo))).toEqual(
      [],
    );
  });
});
