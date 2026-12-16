import { describe, expect, it } from 'vitest';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';
import { carpeta, hipergrafo, obra, ruta, tema } from './_pruebas/obras.ts';
import { compactar, sePublica } from './catalogo.ts';
import { NIVELES_EN_ORDEN } from './lectura.ts';
import { TIPOS_EN_ORDEN } from './nombres.ts';

const UNO = '01_fundamentos_calculo_y_maquina';
const DOCE = '12_concurrencia_paralelismo_y_modelos_de_memoria';
const DIECISEIS = '16_patrones_diseno_y_arquitectura_sistemas';

function biblioteca(recursos: readonly Recurso[], grafo: Hipergrafo = hipergrafo()) {
  return { recursos: new Map(recursos.map((recurso) => [recurso.id, recurso])), hipergrafo: grafo };
}

const claves = (opciones: readonly { readonly clave: string }[]) => opciones.map(({ clave }) => clave);

describe('catálogo compacto del explorador', () => {
  it('cada documento sale una vez: su copia le suma carpeta, temas y rutas', () => {
    const compacto = compactar(
      biblioteca(
        [
          obra({ id: 'a', carpeta: UNO }),
          obra({ id: 'a-en-12', copiaDe: 'a', carpeta: DOCE, tipo: 'libro', nivel: 'avanzado' }),
        ],
        hipergrafo({
          carpetas: [carpeta(UNO), carpeta(DOCE)],
          hiperaristas: [tema('he-concurrency', { recursos: ['a-en-12'] })],
          rutas: [ruta('track-05-concurrency', { recursos: ['a-en-12'] })],
        }),
      ),
    );
    expect(compacto.obras.ids).toEqual(['a']);
    expect(claves(compacto.opciones.carpeta)).toEqual(['01', '12']);
    expect(compacto.miembros.carpeta).toEqual([[0], [0]]);
    expect(compacto.miembros.tema).toEqual([[0]]);
    expect(compacto.miembros.ruta).toEqual([[0]]);
    expect(compacto.obras.carpetas).toEqual([0]);
  });

  it('cada obra apunta a la carpeta de su original, aunque la copia salga antes', () => {
    const compacto = compactar(
      biblioteca([
        obra({ id: 'b', carpeta: DOCE }),
        obra({ id: 'b-en-01', copiaDe: 'b', carpeta: UNO }),
        obra({ id: 'c', carpeta: UNO }),
      ]),
    );
    expect(compacto.obras.ids).toEqual(['c', 'b']);
    expect(claves(compacto.opciones.carpeta)).toEqual(['01', '12']);
    expect(compacto.obras.carpetas).toEqual([0, 1]);
  });

  it('lo que solo puede tener un valor lo pone el original', () => {
    const compacto = compactar(
      biblioteca([
        obra({ id: 'a', tipo: 'articulo', nivel: 'intermedio', titulo: 'Original', anio: 1978 }),
        obra({ id: 'b', copiaDe: 'a', tipo: 'libro', nivel: 'avanzado', titulo: 'Copia', anio: 2001 }),
      ]),
    );
    expect(compacto.opciones.tipo).toEqual([{ clave: 'articulo', etiqueta: 'Artículo' }]);
    expect(compacto.opciones.nivel).toEqual([{ clave: 'intermedio', etiqueta: 'Intermedio' }]);
    expect(compacto.obras.titulos).toEqual(['Original']);
    expect(compacto.obras.anios).toEqual([1978]);
  });

  it('guarda las obras en orden de lectura: carpeta a carpeta y, dentro, de lo fácil a lo difícil', () => {
    const compacto = compactar(
      biblioteca([
        obra({ id: 'patrones', carpeta: DIECISEIS, nivel: 'introductorio' }),
        obra({ id: 'consulta', carpeta: UNO, nivel: 'consulta', anio: 1950 }),
        obra({ id: 'turing', carpeta: UNO, nivel: 'avanzado', anio: 1936 }),
        obra({ id: 'curso', carpeta: UNO, nivel: 'introductorio', anio: 2020 }),
        obra({ id: 'hilos', carpeta: DOCE, nivel: 'intermedio' }),
      ]),
    );
    expect(compacto.obras.ids).toEqual(['curso', 'turing', 'consulta', 'hilos', 'patrones']);
  });

  it('dentro de una carpeta respeta lo que una obra pide leer antes, aunque lo pida a través de una copia', () => {
    const compacto = compactar(
      biblioteca([
        obra({
          id: 'segunda',
          carpeta: UNO,
          nivel: 'introductorio',
          prerrequisitos: [{ clase: 'obra', id: 'primera-en-12' }],
        }),
        obra({ id: 'primera', carpeta: UNO, nivel: 'avanzado' }),
        obra({ id: 'primera-en-12', copiaDe: 'primera', carpeta: DOCE }),
      ]),
    );
    expect(compacto.obras.ids).toEqual(['primera', 'segunda']);
  });

  it('solo ofrece las opciones que tienen alguna obra, en su orden y con su nombre en castellano', () => {
    const compacto = compactar(
      biblioteca([
        obra({ id: 'a', tipo: 'comercial', nivel: 'consulta', acceso: 'referencia-comercial' }),
        obra({ id: 'b', tipo: 'especificacion', nivel: 'introductorio', acceso: 'documentacion-oficial' }),
        obra({ id: 'c', tipo: 'curso', nivel: 'introductorio', acceso: 'obra-abierta' }),
      ]),
    );
    expect(compacto.opciones.tipo).toEqual([
      { clave: 'especificacion', etiqueta: 'Norma o manual' },
      { clave: 'curso', etiqueta: 'Curso o guía' },
      { clave: 'comercial', etiqueta: 'De pago' },
    ]);
    expect(compacto.opciones.nivel).toEqual([
      { clave: 'introductorio', etiqueta: 'Introductorio' },
      { clave: 'consulta', etiqueta: 'De consulta' },
    ]);
    expect(compacto.opciones.acceso).toEqual([
      { clave: 'obra-abierta', etiqueta: 'Obra abierta' },
      { clave: 'documentacion-oficial', etiqueta: 'Documentación oficial' },
      { clave: 'referencia-comercial', etiqueta: 'Referencia comercial' },
    ]);
  });

  it('los tipos y los niveles van siempre en el mismo orden, todos', () => {
    expect(TIPOS_EN_ORDEN).toEqual(['libro', 'articulo', 'especificacion', 'curso', 'comercial']);
    expect(NIVELES_EN_ORDEN).toEqual(['introductorio', 'intermedio', 'avanzado', 'consulta']);
  });

  it('nombra en castellano las familias de licencias y las ordena de la más libre a la más cerrada', () => {
    const familias = [
      'Proprietary / Copyrighted (Official Free or Reference)',
      'Official Standards / Vendor Docs',
      'Author-Authorized Free Distribution',
      'Creative Commons BY-NC',
      'GNU GPL / GFDL',
      'Creative Commons BY-SA',
      'MIT / Apache-2.0 Dual',
      'Apache-2.0',
      'BSD / ISC',
      'MIT',
      'Creative Commons BY',
      'CC0 / Public Domain',
    ];
    const compacto = compactar(
      biblioteca(familias.map((familiaDeLicencia, i) => obra({ id: `o${String(i)}`, familiaDeLicencia }))),
    );
    expect(compacto.opciones.licencia).toEqual([
      { clave: 'dominio-publico', etiqueta: 'Dominio público o CC0' },
      { clave: 'cc-by', etiqueta: 'Creative Commons BY' },
      { clave: 'mit', etiqueta: 'MIT' },
      { clave: 'bsd-isc', etiqueta: 'BSD o ISC' },
      { clave: 'apache', etiqueta: 'Apache 2.0' },
      { clave: 'mit-apache', etiqueta: 'MIT o Apache 2.0' },
      { clave: 'cc-by-sa', etiqueta: 'Creative Commons BY-SA' },
      { clave: 'gnu', etiqueta: 'GNU GPL o GFDL' },
      { clave: 'cc-by-nc', etiqueta: 'Creative Commons BY-NC' },
      { clave: 'permiso-del-autor', etiqueta: 'Gratuita con permiso del autor' },
      { clave: 'normas-y-fabricantes', etiqueta: 'Normas y documentación de fabricantes' },
      { clave: 'derechos-reservados', etiqueta: 'Con derechos reservados' },
    ]);
  });

  it('una familia de licencias desconocida se enseña tal cual, al final y con una clave única', () => {
    const compacto = compactar(
      biblioteca([
        obra({ id: 'a', familiaDeLicencia: 'Zlib  License' }),
        obra({ id: 'b', familiaDeLicencia: 'zlib license' }),
        obra({ id: 'c', familiaDeLicencia: 'MIT' }),
        obra({ id: 'd', familiaDeLicencia: '—' }),
      ]),
    );
    expect(compacto.opciones.licencia).toEqual([
      { clave: 'mit', etiqueta: 'MIT' },
      { clave: 'otra', etiqueta: '—' },
      { clave: 'zlib-license', etiqueta: 'Zlib  License' },
      { clave: 'zlib-license-2', etiqueta: 'zlib license' },
    ]);
  });

  it('las familias desconocidas van por orden alfabético, con los números en su orden', () => {
    const compacto = compactar(
      biblioteca([
        obra({ id: 'a', familiaDeLicencia: 'zlib license' }),
        obra({ id: 'b', familiaDeLicencia: 'Licencia 10' }),
        obra({ id: 'c', familiaDeLicencia: 'ZLIB LICENSE' }),
        obra({ id: 'd', familiaDeLicencia: 'Zlib License' }),
        obra({ id: 'e', familiaDeLicencia: 'Licencia 2' }),
        obra({ id: 'f', familiaDeLicencia: 'APACHE' }),
      ]),
    );
    expect(compacto.opciones.licencia).toEqual([
      { clave: 'apache', etiqueta: 'APACHE' },
      { clave: 'licencia-2', etiqueta: 'Licencia 2' },
      { clave: 'licencia-10', etiqueta: 'Licencia 10' },
      { clave: 'zlib-license', etiqueta: 'ZLIB LICENSE' },
      { clave: 'zlib-license-2', etiqueta: 'Zlib License' },
      { clave: 'zlib-license-3', etiqueta: 'zlib license' },
    ]);
  });

  it('las rutas guardan su orden, cambian copias por originales y no repiten', () => {
    const compacto = compactar(
      biblioteca(
        [
          obra({ id: 'x', nivel: 'introductorio' }),
          obra({ id: 'y', nivel: 'intermedio' }),
          obra({ id: 'z', nivel: 'avanzado' }),
          obra({ id: 'y-copia', copiaDe: 'y', carpeta: DOCE }),
        ],
        hipergrafo({
          rutas: [
            ruta('track-01-bottom-up', {
              titulo: 'Ruta 1 — Ascendente completa: de bits a CUDA',
              recursos: ['z', 'y-copia', 'no-existe', 'x', 'y'],
            }),
            ruta('track-02-vacia', { recursos: ['no-existe'] }),
            ruta('track-especial', { titulo: 'Sin número', recursos: ['x'] }),
          ],
        }),
      ),
    );
    expect(compacto.opciones.ruta).toEqual([
      { clave: '1', etiqueta: 'Ascendente completa: de bits a CUDA' },
      { clave: 'especial', etiqueta: 'Sin número' },
    ]);
    expect(compacto.miembros.ruta).toEqual([[2, 1, 0], [0]]);
  });

  it('una ruta se pide por su número, sin ceros delante, o por su nombre si no lo tiene', () => {
    const compacto = compactar(
      biblioteca(
        [obra({ id: 'x' })],
        hipergrafo({
          rutas: [
            ruta('track-12-arriba', { recursos: ['x'] }),
            ruta('track-3-abajo', { recursos: ['x'] }),
            ruta('track-003-otra-vez', { recursos: ['x'] }),
            ruta('track-propia-track-7', { recursos: ['x'] }),
          ],
        }),
      ),
    );
    expect(claves(compacto.opciones.ruta)).toEqual(['12', '3', '3-2', 'propia-track-7']);
  });

  it('los temas se nombran por su título y se piden por su identificador sin prefijo', () => {
    const compacto = compactar(
      biblioteca(
        [obra({ id: 'a' })],
        hipergrafo({
          hiperaristas: [
            tema('he-concurrency-and-memory-models', { titulo: 'Concurrencia', recursos: ['a'] }),
            tema('he-sin-obras', { recursos: [] }),
          ],
        }),
      ),
    );
    expect(compacto.opciones.tema).toEqual([
      { clave: 'concurrency-and-memory-models', etiqueta: 'Concurrencia' },
    ]);
  });

  it('las carpetas se piden por su número y se nombran por su título', () => {
    const compacto = compactar(
      biblioteca(
        [obra({ id: 'a', carpeta: DOCE }), obra({ id: 'b', carpeta: UNO })],
        hipergrafo({
          carpetas: [carpeta(DOCE, { titulo: 'Concurrencia, paralelismo y modelos de memoria' })],
        }),
      ),
    );
    expect(compacto.opciones.carpeta).toEqual([
      { clave: '01', etiqueta: UNO },
      { clave: '12', etiqueta: 'Concurrencia, paralelismo y modelos de memoria' },
    ]);
  });

  it('los años van del primero al último en que se publicó por primera vez una obra', () => {
    const compacto = compactar(
      biblioteca([
        obra({ id: 'a', anioOriginal: 1936, anio: 2004 }),
        obra({ id: 'b', anioOriginal: 2026, anio: 2026 }),
        obra({ id: 'c', anioOriginal: 1978, anio: 1978 }),
      ]),
    );
    expect(compacto.anios).toEqual({ desde: 1936, hasta: 2026 });
    expect(compacto.obras.aniosOriginales).toEqual([1936, 1978, 2026]);
    expect(compacto.obras.anios).toEqual([2004, 1978, 2026]);
  });

  it('una biblioteca vacía da un catálogo vacío', () => {
    const compacto = compactar(biblioteca([]));
    expect(compacto.obras.ids).toEqual([]);
    expect(compacto.anios).toEqual({ desde: 0, hasta: 0 });
    expect(compacto.opciones.tipo).toEqual([]);
  });

  it('los documentos de origen no se publican: ni salen, ni cuentan, ni dejan su carpeta', () => {
    const compacto = compactar(
      biblioteca(
        [
          obra({ id: 'a', anioOriginal: 1990 }),
          obra({
            id: 'origen',
            carpeta: '00_fuentes_origen',
            acceso: 'documento-de-origen',
            anioOriginal: 2026,
          }),
          obra({ id: 'copia', carpeta: '07_c_y_cpp_estandares_y_modelo_de_objetos', copiaDe: 'origen' }),
        ],
        hipergrafo({ hiperaristas: [tema('he-x', { recursos: ['a', 'origen', 'copia'] })] }),
      ),
    );
    expect(compacto.obras.ids).toEqual(['a']);
    expect(compacto.opciones.carpeta.map(({ clave }) => clave)).toEqual(['01']);
    expect(compacto.opciones.acceso.map(({ clave }) => clave)).toEqual(['obra-abierta']);
    expect(compacto.miembros.tema).toEqual([[0]]);
    expect(compacto.anios).toEqual({ desde: 1990, hasta: 1990 });
  });

  it('dice qué se publica y qué no', () => {
    expect(sePublica(obra({ id: 'a' }))).toBe(true);
    expect(sePublica(obra({ id: 'b', acceso: 'referencia-comercial' }))).toBe(true);
    expect(sePublica(obra({ id: 'c', acceso: 'documento-de-origen' }))).toBe(false);
  });

  it('copia la lista de autores tal cual', () => {
    const autores = ['James C. Corbett', 'Jeffrey Dean', 'Michael Epstein'];
    expect(compactar(biblioteca([obra({ id: 'a', autores })])).obras.autores).toEqual([autores]);
  });
});
