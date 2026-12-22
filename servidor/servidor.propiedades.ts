/**
 * Quien quiera salir de la biblioteca o ver algo que no está en el catálogo tiene que mandar una
 * dirección. Se prueban muchas, montadas con las piezas que se usan para eso.
 */
import { fc, test } from '@fast-check/vitest';
import { afterAll, beforeAll, describe, expect } from 'vitest';
import { pedir } from './_pruebas/peticion.ts';
import { prepararSitio, SECRETO } from './_pruebas/sitio.ts';
import type { Preparado } from './_pruebas/sitio.ts';
import { servir } from './servidor.ts';
import type { Servidor } from './servidor.ts';

let preparado: Preparado;
let servidor: Servidor;

beforeAll(async () => {
  preparado = await prepararSitio();
  servidor = await servir({
    sitio: preparado.sitio,
    puerto: 0,
    documentos: { raiz: preparado.biblioteca, archivos: preparado.archivos },
  });
});

afterAll(async () => {
  await servidor.cerrar();
  await preparado.borrar();
});

const subir = fc.constantFrom(
  '..',
  '%2e%2e',
  '%2E.',
  '.%2e',
  '%252e%252e',
  '...',
  '.',
  '',
  '%c0%ae%c0%ae',
  '..;',
);
const separar = fc.constantFrom('/', '%2f', '%2F', '%5c', '%252f', '//', '/./', '%00/');
const nombre = fc.constantFrom(
  'secreto.txt',
  '01_a',
  'papers',
  'carpeta',
  'enlazado.pdf',
  'enlace.txt',
  'uno.pdf',
  '00_fuentes_origen',
  'privado.html',
  'CATALOGO_MAESTRO.json',
  'biblioteca',
  'dist',
  'etc',
  'passwd',
);
const direccion = fc
  .tuple(
    fc.constantFrom('/documentos/', '/', '/documentos', '/_astro/', '/documentos/01_a/'),
    fc.array(fc.tuple(fc.oneof(subir, nombre), separar), { maxLength: 7 }),
    nombre,
    fc.constantFrom('', '/', '?a=/../', '%00', '%20', '#x'),
  )
  .map(([inicio, tramos, final, cola]) => `${inicio}${tramos.flat().join('')}${final}${cola}`);

describe('ninguna dirección', () => {
  test.prop([direccion])('sale de la biblioteca ni enseña lo que no está en el catálogo', async (ruta) => {
    const { estado, cuerpo } = await pedir(servidor.puerto, ruta);
    expect([200, 308, 400, 404]).toContain(estado);
    expect(cuerpo.includes(SECRETO)).toBe(false);
    expect(cuerpo.includes('root:')).toBe(false);
  });

  test.prop([direccion])('redirige fuera de aquí', async (ruta) => {
    const { estado, cabeceras } = await pedir(servidor.puerto, ruta);
    if (estado === 308) expect(cabeceras.location).toMatch(/^\/[^/\\]/u);
  });

  test.prop([fc.string({ unit: 'binary', maxLength: 40 })])('tira el servidor', async (texto) => {
    const { estado } = await pedir(servidor.puerto, `/documentos/${encodeURI(texto).replaceAll('#', '%23')}`);
    expect([400, 404]).toContain(estado);
  });
});
