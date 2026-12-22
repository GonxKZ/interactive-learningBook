import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { pedir } from './_pruebas/peticion.ts';
import { PDF, prepararSitio, SECRETO } from './_pruebas/sitio.ts';
import type { Preparado } from './_pruebas/sitio.ts';
import { documentosEnDesarrollo } from './desarrollo.ts';

let preparado: Preparado | undefined;
let servidor: Server | undefined;

afterEach(async () => {
  servidor?.closeAllConnections();
  servidor?.close();
  await preparado?.borrar();
});

/** Un servidor que, como el de Vite, contesta «astro» a lo que nadie ha contestado antes. */
async function abrir(base: string): Promise<number> {
  preparado = await prepararSitio();
  const paso = await documentosEnDesarrollo(base, {
    raiz: preparado.biblioteca,
    archivos: preparado.archivos,
  });
  const nuevo = createServer((peticion, respuesta) => {
    paso(peticion, respuesta, () => respuesta.end('astro'));
  });
  servidor = nuevo;
  await new Promise<void>((listo) => nuevo.listen(0, '127.0.0.1', listo));
  const direccion = nuevo.address();
  return typeof direccion === 'object' && direccion !== null ? direccion.port : 0;
}

describe('los documentos mientras se escribe el libro', () => {
  it('se abren en /documentos/; lo demás sigue siendo de Astro', async () => {
    const puerto = await abrir('/');
    expect((await pedir(puerto, '/documentos/01_a/papers/uno.pdf')).cuerpo.toString()).toBe(PDF);
    for (const direccion of ['/', '/documentos', '/biblioteca/documentos/', '/a/../documentos/x', '/%'])
      expect((await pedir(puerto, direccion)).cuerpo.toString()).toBe('astro');
  });

  it('si el libro cuelga de una carpeta, los documentos también', async () => {
    for (const base of ['/estratos', '/estratos/']) {
      const puerto = await abrir(base);
      const { cuerpo } = await pedir(puerto, '/estratos/documentos/01_a/papers/uno.pdf');
      expect(cuerpo.toString()).toBe(PDF);
      expect((await pedir(puerto, '/documentos/01_a/papers/uno.pdf')).cuerpo.toString()).toBe('astro');
      servidor?.closeAllConnections();
      servidor?.close();
      await preparado?.borrar();
    }
  });

  it('un documento que no se puede dar es un 404, no una página de Astro', async () => {
    const puerto = await abrir('/');
    for (const ruta of ['01_a/enlace.txt', '00_fuentes_origen/privado.html', 'nada.pdf', '01_a/papers/']) {
      const { estado, cuerpo } = await pedir(puerto, `/documentos/${ruta}`);
      expect(estado).toBe(404);
      expect(cuerpo.toString()).not.toContain(SECRETO);
    }
  });

  it('ni otro sitio ni otra manera de pedir', async () => {
    const puerto = await abrir('/');
    const uno = '/documentos/01_a/papers/uno.pdf';
    expect((await pedir(puerto, uno, { host: 'ejemplo.org' })).estado).toBe(403);
    expect((await pedir(puerto, uno, { origin: 'https://ejemplo.org' })).estado).toBe(403);
    expect((await pedir(puerto, uno, {}, 'DELETE')).estado).toBe(405);
  });
});
