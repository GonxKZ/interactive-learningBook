import { describe, expect, it } from 'vitest';
import type { Acceso, Recurso } from '#dominio/catalogo/recurso.ts';
import { obra } from '#aplicacion/biblioteca/_pruebas/obras.ts';
import { documentosLegibles, juegoDeCaracteres, presentacionDe } from './documentos.ts';

const conArchivo = (id: string, acceso: Acceso): Recurso =>
  obra({
    id,
    acceso,
    archivo: { ruta: `01_x/${id}.pdf`, sha256: id.repeat(4), bytes: 10, formato: 'pdf', paginas: 1 },
  });

describe('los documentos que se pueden leer en esta máquina', () => {
  it('son los de las obras con archivo, por su ruta', () => {
    const recursos = new Map(
      [
        conArchivo('a', 'obra-abierta'),
        conArchivo('b', 'copia-autorizada'),
        obra({ id: 'c', archivo: null }),
      ].map((una) => [una.id, una]),
    );
    expect([...documentosLegibles(recursos)]).toEqual([
      ['01_x/a.pdf', recursos.get('a')?.archivo],
      ['01_x/b.pdf', recursos.get('b')?.archivo],
    ]);
  });

  it('un documento de origen y una referencia comercial no se sirven nunca', () => {
    const recursos = new Map(
      [conArchivo('a', 'documento-de-origen'), conArchivo('b', 'referencia-comercial')].map((una) => [
        una.id,
        una,
      ]),
    );
    expect(documentosLegibles(recursos).size).toBe(0);
  });
});

describe('cómo se entrega cada formato', () => {
  it('un PDF se abre en el visor del navegador, que no funciona dentro de un «sandbox»', () => {
    const { tipo, descarga, politica } = presentacionDe('pdf');
    expect([tipo, descarga]).toEqual(['application/pdf', false]);
    expect(politica).not.toContain('sandbox');
    expect(politica).toContain("frame-ancestors 'self'");
  });

  it('una página ajena se enseña aislada, sin programas, marcos, formularios ni conexiones', () => {
    const { tipo, descarga, politica } = presentacionDe('html');
    // Sin juego de caracteres: lo dice cada página, y las hay que no son UTF-8.
    expect([tipo, descarga]).toEqual(['text/html', false]);
    const directivas = new Map(
      politica.split('; ').map((una): [string, string] => {
        const [nombre = '', ...resto] = una.split(' ');
        return [nombre, resto.join(' ')];
      }),
    );
    expect(directivas.get('sandbox')).not.toMatch(/allow-(?:scripts|same-origin|forms|top-navigation)/u);
    expect(directivas.get('default-src')).toBe("'none'");
    expect(directivas.get('base-uri')).toBe("'none'");
    expect(directivas.get('form-action')).toBe("'none'");
    expect([...directivas.keys()]).not.toContain('script-src');
    expect([...directivas.keys()]).not.toContain('connect-src');
    expect([...directivas.keys()]).not.toContain('frame-src');
  });

  it.each(['md', 'txt', 'c', 'h', 'py', 'rst', 'adoc'])('%s se lee como texto', (formato) => {
    const { tipo, descarga, politica } = presentacionDe(formato);
    expect([tipo, descarga]).toEqual(['text/plain; charset=utf-8', false]);
    expect(politica).toMatch(/^sandbox;/u);
  });

  it.each([
    ['epub', 'application/epub+zip'],
    ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    ['zip', 'application/zip'],
    ['tgz', 'application/gzip'],
    ['tar.bz2', 'application/x-bzip2'],
    ['svg', 'application/octet-stream'],
    ['constructor', 'application/octet-stream'],
  ])('%s se descarga', (formato, tipo) => {
    expect(presentacionDe(formato)).toMatchObject({ tipo, descarga: true });
  });
});

describe('el juego de caracteres de una página guardada', () => {
  it('es UTF-8 si sus bytes lo son, aunque la página no lo diga o diga otra cosa', () => {
    const bytes = new TextEncoder().encode('<meta charset="iso-8859-1">Göran');
    expect(juegoDeCaracteres(bytes)).toBe('utf-8');
    expect(juegoDeCaracteres(new TextEncoder().encode('solo ASCII'))).toBe('utf-8');
  });

  it('si no lo son, lo decide el navegador con lo que declara la página', () => {
    expect(juegoDeCaracteres(new Uint8Array([0x47, 0xf6, 0x72, 0x61, 0x6e]))).toBeNull();
  });
});
