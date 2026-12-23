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

  it.each([
    'docs/paper.pdf',
    'x/LIBRO.EPUB',
    'a/b.tar',
    'fuentes.zip',
    'clase.ppt',
    'clase.pptx',
    'nota.doc',
    'nota.docx',
  ])('rechaza el formato de %s', (ruta) => {
    expect(defectosDePublicacion(archivo({ ruta, texto: null }))).toEqual([
      'formato propio de la biblioteca primaria, que no se redistribuye',
    ]);
  });

  it('mira la última extensión, no las de en medio', () => {
    expect(defectosDePublicacion(archivo({ ruta: 'src/leer.pdf.ts' }))).toEqual([]);
  });

  it.each([
    'copia/03_sistema_operativo_y_memoria_virtual/indice.html',
    '00_fuentes_origen/indice.html',
    '10_rust_ownership_y_seguridad_de_memoria/a.md',
    '17_gpu_cuda_y_computacion_heterogenea/a.md',
  ])('rechaza «%s», que replica una carpeta de la biblioteca', (ruta) => {
    expect(defectosDePublicacion(archivo({ ruta })).join()).toMatch(/biblioteca primaria/);
  });

  it('no confunde un prefijo numérico propio con una carpeta de biblioteca', () => {
    expect(defectosDePublicacion(archivo({ ruta: 'docs/adr/0003-biblioteca-externa.md' }))).toEqual([]);
    expect(defectosDePublicacion(archivo({ ruta: 'contenido/v2/05-traducir.mdx' }))).toEqual([]);
    expect(defectosDePublicacion(archivo({ ruta: 'datos/18_otros/a.md' }))).toEqual([]);
    expect(defectosDePublicacion(archivo({ ruta: 'datos/v10_resumen/a.md' }))).toEqual([]);
  });

  it.each([
    ['const raiz = "/home/persona/Escritorio";', /ruta absoluta/],
    ['<html data-theme-account-id="abc">', /identificador de cuenta/],
    ['escríbeme a alguien@correo.real.es', /1 correo/],
    ['-----BEGIN PRIVATE KEY-----', /clave privada/],
  ])('detecta información personal en «%s»', (texto, motivo) => {
    expect(defectosDePublicacion(archivo({ texto })).join()).toMatch(motivo);
  });

  it('no se deja engañar por un dominio que empieza como uno permitido', () => {
    const texto = 'a@example.com.real.es';
    expect(defectosDePublicacion(archivo({ texto })).join()).toMatch(/1 correo/);
  });

  it.each([
    '{"url":"https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy.pdf"}',
    'http://ejemplo.org/home/textos/a.html',
  ])('no confunde una carpeta de un servidor web con una ruta personal: %s', (texto) => {
    expect(defectosDePublicacion(archivo({ texto }))).toEqual([]);
  });

  it('deja nombrar los patrones a quien los define y a sus pruebas', () => {
    const texto = '/home/persona';
    for (const ruta of [
      'herramientas/repo/reglas-publicacion.ts',
      'herramientas/repo/reglas-publicacion.prueba.ts',
    ]) {
      expect(defectosDePublicacion(archivo({ ruta, texto }))).toEqual([]);
    }
  });

  it.each([
    'file:///home/persona/apuntes.html',
    'http://localhost:4321/@fs/home/persona/proyecto/a.ts',
    'http://127.0.0.1:4321/@fs/home/persona/proyecto/a.ts',
    'http://[::1]:4321/@fs/home/persona/proyecto/a.ts',
    'https://ejemplo.org/a,/home/persona/b',
    'https://ejemplo.org/abrir?archivo=/home/persona/b',
    '[obra](https://ejemplo.org/a)(/home/persona/b)',
    'PATH=/usr/bin:/home/persona/bin',
    '/mnt/home/persona/copia',
  ])('detecta la ruta personal de «%s»', (texto) => {
    expect(defectosDePublicacion(archivo({ texto })).join()).toMatch(/ruta absoluta/);
  });

  it('busca credenciales también dentro de las direcciones web', () => {
    const texto = `https://ejemplo.org/ghp_${'a1'.repeat(18)}`;
    expect(defectosDePublicacion(archivo({ texto })).join()).toMatch(/credencial/);
  });

  it('admite correos de ejemplo y de noreply', () => {
    const texto = 'a@example.com y 1+x@users.noreply.github.com';
    expect(defectosDePublicacion(archivo({ texto }))).toEqual([]);
  });

  describe('las clausuras de Rust', () => {
    const MIR = [
      'fn suma::{closure#0}(_1: &mut {closure@pila.rs:22:71: 22:74}, _2: &i32) -> i32 {',
      '        _2 = map::<i32, {closure@pila.rs:22:71: 22:74}>(move _3, const ZeroSized: {closure@pila.rs:22:71: 22:74});',
      '        _7 = {closure@mi-modulo_2.rs:128:34: 131:6} { tope: move _8 };',
      'fn bloque() -> {async block@pila.rs:2:61: 2:66} {',
      '    let mut _3: {async closure@pila.rs:4:79: 4:93};',
      '    debug x => (((*(_1.0: &mut {async closure body@pila.rs:4:94: 4:99})) as variant#3).0: u32);',
      '    // {coroutine@pila.rs:1:36: 1:45 (#0)}',
    ].join('\n');

    it('no son correos', () => {
      expect(defectosDePublicacion(archivo({ texto: MIR }))).toEqual([]);
    });

    it.each([
      ['delante', 'ana@correo.es{closure@pila.rs:22:71: 22:74}'],
      ['detrás', '{closure@pila.rs:22:71: 22:74}ana@correo.es'],
      ['dentro, en vez de la clausura', '{ana@correo.es:22:71: 22:74}'],
      ['dentro, en vez del archivo', '{closure@ana@correo.es:22:71: 22:74}'],
      ['dentro, en un archivo con arroba', '{closure@ana@correo.rs:22:71: 22:74}'],
      ['dentro, detrás del archivo', '{closure@pila.rs:22:71: ana@correo.es}'],
      ['de un servidor que no acaba en «.rs»', '{closure@correo.es:22:71: 22:74}'],
      ['de un servidor con más de un nombre', '{closure@correo.pila.rs:22:71: 22:74}'],
      ['sin las llaves', 'closure@pila.rs:22:71: 22:74'],
      ['sin el sitio', '{closure@pila.rs}'],
      ['con el sitio a medias', '{closure@pila.rs:22:71}'],
      ['de otra persona', '{ana@pila.rs:22:71: 22:74}'],
      ['con algo delante del nombre', '{ana.closure@pila.rs:22:71: 22:74}'],
      ['de otra persona, detrás de «async»', '{async ana@pila.rs:22:71: 22:74}'],
      ['pegado a la clase de corutina', '{async block.ana@pila.rs:22:71: 22:74}'],
      ['detrás del sitio de una corutina', '{coroutine@pila.rs:1:36: 1:45 ana@correo.es}'],
    ])('un correo %s sigue saltando', (_, texto) => {
      expect(defectosDePublicacion(archivo({ texto })).join()).toMatch(/correo\(s\)/);
    });

    const alfanumerico = fc.constantFrom('a', 'b', 'x', 'z', '0', '7');
    const letra = fc.constantFrom('a', 'b', 'x', 'z');
    const palabra = (letras: fc.Arbitrary<string>, minLength: number): fc.Arbitrary<string> =>
      fc.string({ unit: letras, minLength, maxLength: 8 });
    const correo = fc
      .tuple(
        palabra(fc.oneof(alfanumerico, fc.constantFrom('.', '_', '+', '-')), 0),
        alfanumerico,
        fc.array(palabra(alfanumerico, 1), { minLength: 1, maxLength: 3 }),
        fc.oneof(fc.constant('rs'), palabra(letra, 2)),
      )
      .map(([empieza, acaba, servidor, pais]) => `${empieza}${acaba}@${[...servidor, pais].join('.')}`);

    test.prop([correo, fc.nat(MIR.length), fc.constantFrom(' ', '"', '>', '}', ',', ':', '\n')])(
      'un correo en cualquier sitio de un volcado de MIR se detecta',
      (suyo, donde, detras) => {
        const texto = `${MIR.slice(0, donde)}${suyo}${detras}${MIR.slice(donde)}`;
        expect(defectosDePublicacion(archivo({ texto })).join()).toMatch(/correo\(s\)/);
      },
    );
  });

  it('admite justo el máximo y dice cuánto sobra por encima', () => {
    expect(defectosDePublicacion(archivo({ bytes: 4 * 1024 * 1024 }))).toEqual([]);
    expect(defectosDePublicacion(archivo({ bytes: 5 * 1024 * 1024 }))).toEqual(['pesa 5.0 MiB (máximo 4)']);
  });

  test.prop([fc.integer({ min: 4 * 1024 * 1024 + 1, max: 2 ** 40 })])(
    'cualquier archivo por encima del máximo se rechaza',
    (bytes) => {
      expect(defectosDePublicacion(archivo({ bytes })).join()).toMatch(/pesa/);
    },
  );
});
