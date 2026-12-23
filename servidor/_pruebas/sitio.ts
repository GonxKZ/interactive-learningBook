/** Un sitio construido y una biblioteca de mentira, con cosas fuera del catálogo que nadie debe ver. */
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { ArchivoLocal } from '#dominio/catalogo/recurso.ts';

/** Está en todo lo que no se debe servir. */
export const SECRETO = 'NADIE-DEBE-LEER-ESTO';

export const PDF = `%PDF-1.7\n${'0123456789'.repeat(100)}`;
export const PAGINA_AJENA =
  '<meta charset="iso-8859-1"><title>Göran</title><link rel="preconnect" href="//ejemplo.org"><script>alert(1)</script>';
export const ESTILO = `body { color: red }\n${'/* relleno */'.repeat(200)}`;

const DOCUMENTOS: Readonly<Record<string, string | Uint8Array>> = {
  '01_a/papers/uno.pdf': PDF,
  '01_a/papers/pagina.html': PAGINA_AJENA,
  '01_a/papers/latina.html': new Uint8Array([0x3c, 0x70, 0x3e, 0xf6]),
  '01_a/notas del autor.md': '# Año',
  '01_a/codigo.tar.bz2': 'BZh9',
  '01_a/vacio.txt': '',
  '01_a/grande.pdf': 'x'.repeat(8_000_000),
};

const SITIO: Readonly<Record<string, string>> = {
  'index.html': `<!doctype html><title>Portada</title>${'<p>hola</p>'.repeat(200)}`,
  '404.html': '<!doctype html><title>No está</title>',
  'historia/index.html': '<!doctype html><title>Historia</title>',
  '_astro/estilo.B3kq9.css': ESTILO,
  'fuentes/letra.43fa9fafea.woff2': 'wOF2',
  'datos.bin': 'binario',
};

export interface Preparado {
  readonly sitio: string;
  readonly biblioteca: string;
  readonly archivos: ReadonlyMap<string, ArchivoLocal>;
  readonly base: string;
  readonly borrar: () => Promise<void>;
}

export async function prepararSitio(): Promise<Preparado> {
  const base = await mkdtemp(join(tmpdir(), 'estratos-servidor-'));
  const sitio = join(base, 'dist');
  const biblioteca = join(base, 'biblioteca');
  const escribir = async (ruta: string, contenido: string | Uint8Array): Promise<void> => {
    await mkdir(dirname(ruta), { recursive: true });
    await writeFile(ruta, contenido);
  };
  for (const [ruta, texto] of Object.entries(SITIO)) await escribir(join(sitio, ruta), texto);
  for (const [ruta, texto] of Object.entries(DOCUMENTOS)) await escribir(join(biblioteca, ruta), texto);

  await escribir(join(base, 'secreto.txt'), SECRETO);
  await escribir(join(base, 'fuera/enlazado.pdf'), SECRETO);
  await escribir(join(biblioteca, '00_fuentes_origen/privado.html'), SECRETO);
  await escribir(join(biblioteca, 'CATALOGO_MAESTRO.json'), SECRETO);
  await symlink(join(base, 'secreto.txt'), join(biblioteca, '01_a/enlace.txt'));
  await symlink(join(base, 'fuera'), join(biblioteca, '01_a/carpeta'));
  await symlink(join(base, 'secreto.txt'), join(sitio, 'enlace.txt'));

  const tamanos = Object.entries(DOCUMENTOS).map(([ruta, contenido]): [string, number] => [
    ruta,
    Buffer.byteLength(contenido),
  ]);
  const archivos = new Map(
    // Aunque el catálogo los nombrase, un enlace simbólico no se sigue.
    [
      ...tamanos,
      ['01_a/enlace.txt', SECRETO.length] satisfies [string, number],
      ['01_a/carpeta/enlazado.pdf', SECRETO.length] satisfies [string, number],
      ['01_a/ya-no-esta.pdf', 5] satisfies [string, number],
      ['01_a/papers', 5] satisfies [string, number],
    ].map(([ruta, bytes]): [string, ArchivoLocal] => [
      ruta,
      {
        ruta,
        bytes,
        sha256: 'a'.repeat(64),
        formato: ruta.slice(ruta.indexOf('.') + 1),
        paginas: null,
      },
    ]),
  );
  return { sitio, biblioteca, archivos, base, borrar: () => rm(base, { recursive: true, force: true }) };
}
