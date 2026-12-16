import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { type ArchivoInspeccionable, defectosDePublicacion } from './reglas-publicacion.ts';

const archivo = (parcial: Partial<ArchivoInspeccionable>): ArchivoInspeccionable => ({
  ruta: 'src/domain/ejemplo.ts',
  bytes: 120,
  texto: 'export const x = 1;',
  ...parcial,
});

describe('defectosDePublicacion', () => {
  it('acepta código corriente', () => {
    expect(defectosDePublicacion(archivo({}))).toEqual([]);
  });

  it.each(['docs/paper.pdf', 'x/LIBRO.EPUB', 'a/b.tar', 'fuentes.zip'])(
    'rechaza el formato de %s',
    (ruta) => {
      expect(defectosDePublicacion(archivo({ ruta, texto: null }))).toHaveLength(1);
    },
  );

  it('rechaza rutas que replican carpetas de la biblioteca', () => {
    const ruta = 'copia/03_sistema_operativo_y_memoria_virtual/indice.html';
    expect(defectosDePublicacion(archivo({ ruta })).join()).toMatch(/biblioteca primaria/);
  });

  it('no confunde un prefijo numérico propio con una carpeta de biblioteca', () => {
    expect(defectosDePublicacion(archivo({ ruta: 'docs/adr/0003-biblioteca-externa.md' }))).toEqual([]);
    expect(defectosDePublicacion(archivo({ ruta: 'contenido/v2/05-traducir.mdx' }))).toEqual([]);
  });

  it.each([
    ['const raiz = "/home/persona/Escritorio";', /ruta absoluta/],
    ['<html data-theme-account-id="abc">', /identificador de cuenta/],
    ['escríbeme a alguien@correo.real.es', /1 correo/],
    ['-----BEGIN PRIVATE KEY-----', /clave privada/],
  ])('detecta información personal en «%s»', (texto, motivo) => {
    expect(defectosDePublicacion(archivo({ texto })).join()).toMatch(motivo);
  });

  it('admite correos de ejemplo y de noreply', () => {
    const texto = 'a@example.com y 1+x@users.noreply.github.com';
    expect(defectosDePublicacion(archivo({ texto }))).toEqual([]);
  });

  test.prop([fc.integer({ min: 4 * 1024 * 1024 + 1, max: 2 ** 40 })])(
    'cualquier archivo por encima del máximo se rechaza',
    (bytes) => {
      expect(defectosDePublicacion(archivo({ bytes })).join()).toMatch(/pesa/);
    },
  );
});
