import { existsSync } from 'node:fs';
import { appendFile, readdir, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { join } from 'node:path';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pedir as pedirA } from './_pruebas/peticion.ts';
import type { Respuesta } from './_pruebas/peticion.ts';
import { ESTILO, PAGINA_AJENA, PDF, prepararSitio, SECRETO } from './_pruebas/sitio.ts';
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

const pedir = (
  direccion: string,
  cabeceras: Readonly<Record<string, string>> = {},
  metodo = 'GET',
): Promise<Respuesta> => pedirA(servidor.puerto, direccion, cabeceras, metodo);

const UNO = '/documentos/01_a/papers/uno.pdf';

describe('el libro construido', () => {
  it('escucha solo en esta máquina', () => {
    expect(servidor.origen).toBe(`http://127.0.0.1:${servidor.puerto}`);
  });

  it('sirve la portada y las páginas de cada carpeta', async () => {
    const portada = await pedir('/');
    expect(portada.estado).toBe(200);
    expect(portada.cabeceras['content-type']).toBe('text/html; charset=utf-8');
    expect(portada.cuerpo.toString()).toContain('Portada');
    expect((await pedir('/historia/?q=1')).cuerpo.toString()).toContain('Historia');
  });

  it('a la dirección de una carpeta le añade la barra, sin perder la consulta', async () => {
    const { estado, cabeceras } = await pedir('/historia?q=a%20b');
    expect([estado, cabeceras.location]).toEqual([308, '/historia/?q=a%20b']);
  });

  it('lo que no existe da la página de error del libro', async () => {
    for (const direccion of ['/nada', '/nada/', '/index.html/', '/historia/nada.css', '/enlace.txt']) {
      const { estado, cuerpo } = await pedir(direccion);
      expect([direccion, estado]).toEqual([direccion, 404]);
      expect(cuerpo.toString()).toContain('No está');
    }
  });

  it('la página de error va siempre entera y con su estado', async () => {
    const { etag = '' } = (await pedir('/nada')).cabeceras;
    for (const cabeceras of [{ range: 'bytes=0-1' }, { 'if-none-match': etag }, { 'if-none-match': '*' }]) {
      const { estado, cuerpo } = await pedir('/nada', cabeceras);
      expect(estado).toBe(404);
      expect(cuerpo.toString()).toContain('No está');
    }
  });

  it('lo que lleva huella en el nombre se guarda para siempre; lo demás se pregunta cada vez', async () => {
    const guardado = async (direccion: string): Promise<string | undefined> =>
      (await pedir(direccion)).cabeceras['cache-control'];
    expect(await guardado('/_astro/estilo.B3kq9.css')).toBe('public, max-age=31536000, immutable');
    expect(await guardado('/fuentes/letra.43fa9fafea.woff2')).toBe('public, max-age=31536000, immutable');
    expect(await guardado('/')).toBe('no-cache');
    expect(await guardado('/datos.bin')).toBe('no-cache');
  });

  it('manda comprimido lo que se puede comprimir', async () => {
    const br = await pedir('/_astro/estilo.B3kq9.css', { 'accept-encoding': 'gzip, br' });
    expect(br.cabeceras['content-encoding']).toBe('br');
    expect(br.cabeceras.vary).toBe('Accept-Encoding');
    expect(Number(br.cabeceras['content-length'])).toBe(br.cuerpo.length);
    expect(brotliDecompressSync(br.cuerpo).toString()).toBe(ESTILO);

    const gzip = await pedir('/_astro/estilo.B3kq9.css', { 'accept-encoding': 'gzip' });
    expect(gzip.cabeceras['content-encoding']).toBe('gzip');
    expect(gunzipSync(gzip.cuerpo).toString()).toBe(ESTILO);
    expect(gzip.cabeceras.etag).not.toBe(br.cabeceras.etag);

    const normal = await pedir('/_astro/estilo.B3kq9.css');
    expect(normal.cabeceras['content-encoding']).toBeUndefined();
    expect(normal.cabeceras.vary).toBe('Accept-Encoding');
    expect(normal.cuerpo.toString()).toBe(ESTILO);
  });

  it('comprime de antemano todo lo que luego manda comprimido', async () => {
    // La portada y la hoja de estilo; lo demás es demasiado pequeño o ya viene comprimido.
    expect(await servidor.calentar()).toBe(2);
  });

  it('no comprime lo que ya lo está ni lo que ocupa menos que un paquete', async () => {
    for (const direccion of ['/fuentes/letra.43fa9fafea.woff2', '/historia/']) {
      const { cabeceras } = await pedir(direccion, { 'accept-encoding': 'br' });
      expect(cabeceras['content-encoding']).toBeUndefined();
    }
  });

  it('si se vuelve a construir, sirve lo nuevo', async () => {
    const pagina = join(preparado.sitio, 'nueva.html');
    const antes = 'a'.repeat(3000);
    await writeFile(pagina, antes);
    const primera = await pedir('/nueva.html', { 'accept-encoding': 'br' });
    expect(brotliDecompressSync(primera.cuerpo).toString()).toBe(antes);
    await appendFile(pagina, 'b');
    const segunda = await pedir('/nueva.html', {
      'accept-encoding': 'br',
      'if-none-match': primera.cabeceras.etag ?? '',
    });
    expect(segunda.estado).toBe(200);
    expect(brotliDecompressSync(segunda.cuerpo).toString()).toBe(`${antes}b`);
  });

  it('sus páginas llevan las cabeceras de seguridad', async () => {
    const { cabeceras } = await pedir('/');
    expect(cabeceras).toMatchObject({
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'cross-origin-opener-policy': 'same-origin',
      'cross-origin-resource-policy': 'same-origin',
    });
    const politica = cabeceras['content-security-policy'];
    expect(politica).toContain("default-src 'self'");
    expect(politica).toContain("object-src 'none'");
    expect(politica).toContain("frame-ancestors 'self'");
    expect(cabeceras['x-powered-by']).toBeUndefined();
  });
});

describe('los documentos de la biblioteca', () => {
  it('entrega un PDF para el visor del navegador, con su nombre', async () => {
    const { estado, cabeceras, cuerpo } = await pedir(UNO);
    expect(estado).toBe(200);
    expect(cuerpo.toString()).toBe(PDF);
    expect(cabeceras).toMatchObject({
      'content-type': 'application/pdf',
      'content-length': String(PDF.length),
      'content-disposition': "inline; filename*=UTF-8''uno.pdf",
      'accept-ranges': 'bytes',
      'cache-control': 'private, no-cache',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'cross-origin-resource-policy': 'same-origin',
    });
  });

  it('entrega solo el trozo que se pide', async () => {
    const trozo = await pedir(UNO, { range: 'bytes=9-18' });
    expect([trozo.estado, trozo.cuerpo.toString()]).toEqual([206, '0123456789']);
    expect(trozo.cabeceras['content-range']).toBe(`bytes 9-18/${PDF.length}`);
    expect(trozo.cabeceras['content-length']).toBe('10');

    const final = await pedir(UNO, { range: 'bytes=-3' });
    expect([final.estado, final.cuerpo.toString()]).toEqual([206, '789']);

    const imposible = await pedir(UNO, { range: 'bytes=999999-' });
    expect([imposible.estado, imposible.cuerpo.length]).toEqual([416, 0]);
    expect(imposible.cabeceras['content-range']).toBe(`bytes */${PDF.length}`);
  });

  it('si el documento cambió entre dos trozos, lo manda entero', async () => {
    const { etag = '' } = (await pedir(UNO)).cabeceras;
    expect((await pedir(UNO, { range: 'bytes=0-1', 'if-range': etag })).estado).toBe(206);
    expect((await pedir(UNO, { range: 'bytes=0-1', 'if-range': '"otra"' })).estado).toBe(200);
  });

  it('no repite lo que quien pide ya tiene', async () => {
    const { etag = '' } = (await pedir(UNO)).cabeceras;
    const { estado, cuerpo, cabeceras } = await pedir(UNO, { 'if-none-match': etag, range: 'bytes=0-1' });
    expect([estado, cuerpo.length]).toEqual([304, 0]);
    expect(cabeceras.etag).toBe(etag);
  });

  it('a HEAD responde lo mismo, sin cuerpo', async () => {
    const { estado, cabeceras, cuerpo } = await pedir(UNO, {}, 'HEAD');
    expect([estado, cuerpo.length]).toEqual([200, 0]);
    expect(cabeceras['content-length']).toBe(String(PDF.length));
  });

  it('una página ajena llega entera, aislada y con su juego de caracteres', async () => {
    const { cabeceras, cuerpo } = await pedir('/documentos/01_a/papers/pagina.html');
    // Todo igual, salvo la etiqueta que avisaría a otro sitio.
    expect(cuerpo.toString()).toBe(PAGINA_AJENA.replace('rel="preconnect"', '_el="preconnect"'));
    expect(cabeceras['content-length']).toBe(String(Buffer.byteLength(PAGINA_AJENA)));
    expect(cabeceras['x-dns-prefetch-control']).toBe('off');
    expect(cabeceras['content-type']).toBe('text/html; charset=utf-8');
    expect(cabeceras['content-security-policy']).toMatch(/^sandbox/u);
    expect(cabeceras['content-security-policy']).not.toContain('allow-scripts');
    const latina = await pedir('/documentos/01_a/papers/latina.html');
    expect(latina.cabeceras['content-type']).toBe('text/html');
    expect([...latina.cuerpo]).toEqual([0x3c, 0x70, 0x3e, 0xf6]);
    const { etag = '' } = cabeceras;
    expect((await pedir('/documentos/01_a/papers/pagina.html', { 'if-none-match': etag })).estado).toBe(304);
  });

  it('un nombre con espacios se escribe codificado; un comprimido se descarga', async () => {
    const notas = await pedir('/documentos/01_a/notas%20del%20autor.md');
    expect(notas.cabeceras['content-type']).toBe('text/plain; charset=utf-8');
    expect(notas.cabeceras['content-disposition']).toBe("inline; filename*=UTF-8''notas%20del%20autor.md");
    const codigo = await pedir('/documentos/01_a/codigo.tar.bz2');
    expect(codigo.cabeceras['content-disposition']).toBe("attachment; filename*=UTF-8''codigo.tar.bz2");
  });

  it('un documento vacío no da error', async () => {
    const { estado, cuerpo } = await pedir('/documentos/01_a/vacio.txt');
    expect([estado, cuerpo.length]).toEqual([200, 0]);
  });

  it.each([
    ['no está en el catálogo', '/documentos/00_fuentes_origen/privado.html'],
    ['es el propio catálogo', '/documentos/CATALOGO_MAESTRO.json'],
    ['es un enlace simbólico', '/documentos/01_a/enlace.txt'],
    ['pasa por una carpeta enlazada', '/documentos/01_a/carpeta/enlazado.pdf'],
    ['ya no está en disco', '/documentos/01_a/ya-no-esta.pdf'],
    ['es una carpeta', '/documentos/01_a/papers'],
    ['acaba en barra', `${UNO}/`],
    ['es la raíz', '/documentos/'],
    ['es la raíz sin barra', '/documentos'],
    ['cambia una mayúscula', '/documentos/01_A/papers/uno.pdf'],
    ['cambia una mayúscula en «documentos»', '/Documentos/01_a/papers/uno.pdf'],
  ])('no sirve lo que %s', async (_, direccion) => {
    const { estado, cuerpo } = await pedir(direccion);
    expect(estado).toBe(404);
    expect(cuerpo.toString()).not.toContain(SECRETO);
  });

  it.each([
    '/documentos/../secreto.txt',
    '/documentos/01_a/../../secreto.txt',
    '/documentos/%2e%2e/secreto.txt',
    '/documentos/%252e%252e/secreto.txt',
    '/documentos/..%2fsecreto.txt',
    '/documentos/..%5csecreto.txt',
    '/documentos//etc/passwd',
    '/documentos/%2fetc%2fpasswd',
    '/documentos/01_a/papers/uno.pdf%00.html',
    '/../secreto.txt',
    '//etc/passwd',
  ])('la dirección %s es incorrecta', async (direccion) => {
    const { estado, cuerpo } = await pedir(direccion);
    expect(estado).toBe(400);
    expect(cuerpo.toString()).not.toContain(SECRETO);
  });
});

describe('quién puede pedir y qué', () => {
  it('un dominio de fuera que apunte a esta máquina no obtiene nada', async () => {
    for (const host of ['ejemplo.org', `ejemplo.org:${servidor.puerto}`]) {
      const { estado, cuerpo } = await pedir(UNO, { host });
      expect(estado).toBe(403);
      expect(cuerpo.toString()).not.toContain('%PDF');
    }
    expect((await pedir('/', { host: `localhost:${servidor.puerto}` })).estado).toBe(200);
  });

  it('solo se puede leer', async () => {
    for (const metodo of ['POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH']) {
      const { estado, cabeceras } = await pedir(UNO, {}, metodo);
      expect([metodo, estado, cabeceras.allow]).toEqual([metodo, 405, 'GET, HEAD']);
    }
  });

  it('no autoriza a leer desde otro sitio', async () => {
    const { estado, cabeceras, cuerpo } = await pedir(UNO, { origin: 'https://ejemplo.org' });
    expect(estado).toBe(403);
    expect(cabeceras['access-control-allow-origin']).toBeUndefined();
    expect(cuerpo.toString()).not.toContain('%PDF');
  });

  it('una página de otro sitio no obtiene nada aunque no diga quién es', async () => {
    // Una imagen o un programa se piden sin `Origin`. El navegador lo cuenta en otras cabeceras.
    for (const destino of ['image', 'script', 'iframe', 'empty']) {
      const { estado } = await pedir(UNO, { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': destino });
      expect([destino, estado]).toEqual([destino, 403]);
    }
    const enlace = await pedir(UNO, { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'document' });
    expect(enlace.estado).toBe(200);
  });
});

describe('muchas peticiones a la vez', () => {
  it.skipIf(!existsSync('/proc/self/fd'))('no se mezclan, y ningún archivo se queda abierto', async () => {
    const abiertos = async (): Promise<number> => (await readdir('/proc/self/fd')).length;
    const antes = await abiertos();
    const respuestas = await Promise.all(
      Array.from({ length: 200 }, (_, i) =>
        i % 2 === 0 ? pedir(UNO, { range: `bytes=${i}-${i}` }) : pedir('/', { 'accept-encoding': 'br' }),
      ),
    );
    respuestas.forEach(({ estado, cuerpo }, i) => {
      expect(estado).toBe(i % 2 === 0 ? 206 : 200);
      if (i % 2 === 0) expect(cuerpo.toString()).toBe(PDF.charAt(i));
    });
    await expect.poll(abiertos).toBeLessThanOrEqual(antes + 2);
  });

  it('si quien pide se va a medias, el servidor sigue', async () => {
    const grande = '/documentos/01_a/grande.pdf';
    await new Promise<void>((listo, fallo) => {
      const peticion = request(
        { host: '127.0.0.1', port: servidor.puerto, path: grande, agent: false },
        (respuesta) => {
          respuesta.once('data', () => {
            respuesta.destroy();
            listo();
          });
        },
      );
      peticion.on('error', fallo).end();
    });
    expect((await pedir(UNO)).estado).toBe(200);
  });
});

describe('sin la biblioteca', () => {
  it('el libro se sirve igual y los documentos no están', async () => {
    const solo = await servir({ sitio: preparado.sitio, puerto: 0, documentos: null });
    try {
      expect((await pedirA(solo.puerto, '/')).estado).toBe(200);
      const { estado, cuerpo } = await pedirA(solo.puerto, UNO);
      expect([estado, cuerpo.toString()]).toEqual([404, expect.stringContaining('No está')]);
    } finally {
      await solo.cerrar();
    }
  });
});
