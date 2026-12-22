import { describe, expect, it } from 'vitest';
import { LEXICO } from './_pruebas/lexico.ts';
import { SIN_SELECCION } from './filtro.ts';
import type { Selecciones } from './filtro.ts';
import { escribirRenglon, explicarRenglon, leerRenglon } from './renglon.ts';

const leer = (texto: string) => leerRenglon(texto, LEXICO).filtro;
const con = (selecciones: Partial<Selecciones>): Selecciones => ({ ...SIN_SELECCION, ...selecciones });
const anios = (texto: string) => leer(texto).anios;

describe('lo que se escribe en el renglón', () => {
  it('entiende las palabras que son casillas, en cualquier orden y sin tildes', () => {
    const pedido = {
      texto: '',
      selecciones: con({
        tipo: ['articulo'],
        acceso: ['obra-abierta'],
        nivel: ['avanzado'],
        carpeta: ['12'],
      }),
      anios: { desde: 1978, hasta: 1978 },
    };
    expect(leer('artículo abierto avanzado carpeta 12 1978')).toEqual(pedido);
    expect(leer('1978, Carpeta 12: ARTICULOS avanzados y abiertos')).toEqual(pedido);
  });

  it('lo demás se busca en los títulos y en los autores', () => {
    expect(leer('lamport 1978 artículo')).toEqual({
      texto: 'lamport',
      selecciones: con({ tipo: ['articulo'] }),
      anios: { desde: 1978, hasta: 1978 },
    });
    expect(leer('libros de Knuth sobre C++').texto).toBe('knuth c++');
    expect(leer('')).toEqual({ texto: '', selecciones: SIN_SELECCION, anios: null });
  });

  it.each([
    ['libros', { tipo: ['libro'] }],
    ['norma', { tipo: ['especificacion'] }],
    ['manuales', { tipo: ['especificacion'] }],
    ['especificación', { tipo: ['especificacion'] }],
    ['guías', { tipo: ['curso'] }],
    ['de pago', { tipo: ['comercial'] }],
    ['comerciales', { tipo: ['comercial'] }],
    ['introductoria', { nivel: ['introductorio'] }],
    ['intermedios', { nivel: ['intermedio'] }],
    ['de consulta', { nivel: ['consulta'] }],
    ['obras abiertas', { acceso: ['obra-abierta'] }],
    ['documentación oficial', { acceso: ['documentacion-oficial'] }],
    ['borradores de norma', { acceso: ['borrador-de-norma'] }],
    ['propuestas', { acceso: ['propuesta'] }],
    ['copia autorizada', { acceso: ['copia-autorizada'] }],
    ['gratuitas en parte', { acceso: ['parcialmente-gratuita'] }],
    ['carpeta 1', { carpeta: ['01'] }],
    ['carpetas 12 y 16', { carpeta: ['12', '16'] }],
    ['carpetas 16,12', { carpeta: ['12', '16'] }],
    ['carpeta rust', { carpeta: ['10'] }],
    ['ruta 5', { ruta: ['5'] }],
    ['licencia MIT', { licencia: ['mit'] }],
    ['licencia creative commons by', { licencia: ['cc-by'] }],
    ['licencia creative commons', { licencia: ['cc-by', 'cc-by-sa'] }],
    ['tema concurrencia', { tema: ['concurrency-and-memory-models'] }],
    ['tema memoria', { tema: ['concurrency-and-memory-models', 'full-stack-memory-and-ownership'] }],
    ['capítulo 2·8', { capitulo: ['tlb'] }],
    ['capítulos 2.8 y 6-12', { capitulo: ['tlb', 'cerrojos'] }],
    ['libro o artículo', { tipo: ['libro', 'articulo'] }],
  ] satisfies readonly (readonly [string, Partial<Selecciones>])[])('«%s»', (texto, selecciones) => {
    expect(leer(texto)).toMatchObject({ selecciones: con(selecciones), anios: null });
  });

  it.each([
    ['1978', 1978, 1978],
    ['1970-1990', 1970, 1990],
    ['1970–1990', 1970, 1990],
    ['1990 - 1970', 1970, 1990],
    ['de 1970 a 1990', 1970, 1990],
    ['entre 1970 y 1990', 1970, 1990],
    ['desde 1970', 1970, 2026],
    ['hasta 1990', 1936, 1990],
    ['desde 1970 hasta 1990', 1970, 1990],
    ['antes de 1980', 1936, 1979],
    ['después de 1980', 1981, 2026],
    ['años 70', 1970, 1979],
    ['años 20', 2020, 2029],
    ['años 30', 1930, 1939],
  ])('los años de «%s»', (texto, desde, hasta) => {
    expect(leer(texto)).toEqual({ texto: '', selecciones: SIN_SELECCION, anios: { desde, hasta } });
  });

  it('detrás de un capítulo o de una carpeta, un año sigue siendo un año', () => {
    expect(leer('capítulo 6·12 1936')).toEqual({
      texto: '',
      selecciones: con({ capitulo: ['cerrojos'] }),
      anios: { desde: 1936, hasta: 1936 },
    });
    expect(leer('carpeta 12 1978 lamport')).toEqual({
      texto: 'lamport',
      selecciones: con({ carpeta: ['12'] }),
      anios: { desde: 1978, hasta: 1978 },
    });
  });

  it('entre comillas, una palabra se busca tal cual', () => {
    for (const texto of ['"libro"', '«libro»', '“libro”']) {
      expect(leer(texto)).toEqual({ texto: 'libro', selecciones: SIN_SELECCION, anios: null });
    }
    expect(leer('"1984"')).toMatchObject({ texto: '1984', anios: null });
    expect(anios('desde "1984"')).toBeNull();
    expect(leer('""').texto).toBe('');
  });

  it('una opción que no existe no cambia el filtro y queda señalada', () => {
    const { filtro, partes } = leerRenglon('libro carpeta 99 capítulo 9.9 licencia', LEXICO);
    expect(filtro).toEqual({ texto: '', selecciones: con({ tipo: ['libro'] }), anios: null });
    expect(partes).toEqual([
      { clase: 'opcion', escrito: 'libro', faceta: 'tipo', claves: ['libro'] },
      { clase: 'no-existe', escrito: 'carpeta 99' },
      { clase: 'no-existe', escrito: 'capítulo 9.9' },
      { clase: 'no-existe', escrito: 'licencia' },
    ]);
    const sinCursos = { ...LEXICO, opciones: { ...LEXICO.opciones, tipo: [] } };
    expect(leerRenglon('curso', sinCursos).partes).toEqual([{ clase: 'no-existe', escrito: 'curso' }]);
  });

  it('cada trozo conserva cómo se escribió', () => {
    expect(leerRenglon('Lamport, desde 1970 de pago carpetas 12 y 16', LEXICO).partes).toEqual([
      { clase: 'busqueda', escrito: 'Lamport' },
      { clase: 'anios', escrito: 'desde 1970' },
      { clase: 'opcion', escrito: 'de pago', faceta: 'tipo', claves: ['comercial'] },
      { clase: 'opcion', escrito: 'carpetas 12', faceta: 'carpeta', claves: ['12'] },
      { clase: 'opcion', escrito: '16', faceta: 'carpeta', claves: ['16'] },
    ]);
  });
});

describe('escribir un filtro en el renglón', () => {
  it('lo deja como lo escribiría una persona', () => {
    const filtro = {
      texto: 'lamport',
      selecciones: con({ carpeta: ['01', '12'], tipo: ['articulo'], ruta: ['5'], capitulo: ['tlb'] }),
      anios: { desde: 1970, hasta: 1990 },
    };
    expect(escribirRenglon(filtro, LEXICO)).toBe(
      'lamport carpeta 1 carpeta 12 artículo ruta 5 capítulo 2·8 1970-1990',
    );
    expect(escribirRenglon({ ...filtro, texto: '', selecciones: SIN_SELECCION, anios: null }, LEXICO)).toBe(
      '',
    );
  });

  it('pone entre comillas lo que suelto querría decir otra cosa', () => {
    const buscar = (texto: string) =>
      escribirRenglon({ texto, selecciones: SIN_SELECCION, anios: null }, LEXICO);
    expect(buscar('libro 1984 the')).toBe('"libro" "1984" the');
    expect(buscar('.net 5"8')).toBe('".net" 5"8');
  });
});

describe('la letra pequeña', () => {
  const explicar = (texto: string) =>
    explicarRenglon(leerRenglon(texto, LEXICO), LEXICO, (palabra) => 'leslie lamport'.includes(palabra));

  it('dice cada condición, y dentro de una faceta que basta con una', () => {
    expect(
      explicar('lamport libro artículo carpeta 12 ruta 5 licencia mit capítulo 2·8 de 1970 a 1990'),
    ).toEqual({
      entendido: [
        'Carpeta 12: Concurrencia, paralelismo y modelos de memoria',
        'Libro, o Artículo',
        'Licencia: MIT',
        'Ruta 5: Concurrencia, paralelismo y modelos de memoria hardware-software',
        'Capítulo 2·8: ¿Cómo es que mi programa no va cinco veces más lento?',
        'De 1970 a 1990',
        'Con «lamport» en el título o en los autores',
      ],
      sinEntender: [],
    });
    expect(explicar('1978').entendido).toEqual(['De 1978']);
  });

  it('dice lo que no ha entendido: lo que no existe y lo que no lleva ninguna obra', () => {
    expect(explicar('lamport carpeta 99 xyzzy')).toEqual({
      entendido: ['Con «lamport» en el título o en los autores'],
      sinEntender: ['carpeta 99', 'xyzzy'],
    });
  });
});
