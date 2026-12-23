import { describe, expect, it } from 'vitest';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';
import { indexarConexiones } from '#dominio/conexiones/conexiones.ts';
import { carpeta, hipergrafo, obra, ruta, tema } from './_pruebas/obras.ts';
import { compactar } from './catalogo.ts';
import {
  carpetasPublicables,
  obrasAnadidas,
  obrasPublicables,
  prepararCarpeta,
  prepararObra,
  tamanoLegible,
} from './paginas.ts';

function bibliotecaDePrueba(obras: readonly Recurso[], modo: Biblioteca['modo'] = 'completa') {
  return {
    modo,
    recursos: new Map<IdRecurso, Recurso>(obras.map((una) => [una.id, una])),
    hipergrafo: hipergrafo({
      carpetas: [
        carpeta('00_fuentes_origen', { titulo: 'Fuentes de origen' }),
        carpeta('01_fundamentos_calculo_y_maquina', {
          titulo: 'Fundamentos',
          continuaEn: ['02_cpu_caches_y_transferencia'],
          entradas: ['turing-1936'],
          hiperaristas: ['he-causal'],
        }),
        carpeta('02_cpu_caches_y_transferencia', {
          titulo: 'CPU y cachés',
          prerrequisitos: ['01_fundamentos_calculo_y_maquina', '00_fuentes_origen'],
        }),
      ],
      hitos: [
        {
          id: 'ms-1936-turing',
          anio: 1936,
          aniosDeSusFuentes: { desde: 1936, hasta: 1936 },
          fechas: {},
          titulo: 'Máquina de Turing',
          era: '1936-1956: Cimientos',
          arco: 'Cálculo',
          carpetas: ['01_fundamentos_calculo_y_maquina'],
          recursos: ['turing-1936'],
          problemaPrevio: 'Definir algoritmo',
          mecanismo: 'Máquina abstracta',
          queResolvio: 'Límites de lo computable',
          nuevoLimite: 'Problemas indecidibles',
        },
      ],
      hiperaristas: [tema('he-causal', { titulo: 'Columna causal' })],
      rutas: [ruta('track-01-base', { titulo: 'Ruta 1 — Ascendente completa' })],
    }),
  };
}

describe('páginas de la biblioteca', () => {
  const origen = obra({
    id: '00-origen',
    carpeta: '00_fuentes_origen',
    acceso: 'documento-de-origen',
    url: '',
  });
  const turing = obra({
    id: 'turing-1936',
    titulo: 'On Computable Numbers',
    anio: 1936,
    anioOriginal: 1936,
    nivel: 'introductorio',
    archivo: {
      ruta: '01_fundamentos_calculo_y_maquina/papers/1936 turing.pdf',
      sha256: 'a'.repeat(64),
      bytes: 2 * 1024 * 1024 + 512 * 1024,
      formato: 'pdf',
      paginas: 36,
    },
    hitos: ['ms-1936-turing'],
    hiperaristas: ['he-causal'],
    rutas: ['track-01-base'],
  });
  const comercial = obra({
    id: 'kr-1988',
    titulo: 'The C Programming Language',
    anio: 1988,
    anioOriginal: 1978,
    tipo: 'comercial',
    acceso: 'referencia-comercial',
    carpeta: '01_fundamentos_calculo_y_maquina',
    nivel: 'intermedio',
    idioma: 'en',
    archivo: null,
    prerrequisitos: [
      { clase: 'obra', id: 'turing-1936' },
      { clase: 'obra', id: '00-origen' },
      { clase: 'carpeta', id: '02_cpu_caches_y_transferencia' },
      { clase: 'saber', texto: 'C básico' },
    ],
    relacionados: ['turing-1936', '00-origen'],
  });
  const copia = obra({
    id: 'turing-copia',
    titulo: 'On Computable Numbers',
    carpeta: '02_cpu_caches_y_transferencia',
    copiaDe: 'turing-1936',
    url: '',
    idioma: 'es',
  });
  const biblioteca = bibliotecaDePrueba([origen, turing, comercial, copia]);

  it('deja fuera los documentos de origen y su carpeta', () => {
    expect(obrasPublicables(biblioteca).map(({ id }) => id)).toEqual([
      'turing-1936',
      'kr-1988',
      'turing-copia',
    ]);
    expect(carpetasPublicables(biblioteca).map(({ id }) => id)).toEqual([
      '01_fundamentos_calculo_y_maquina',
      '02_cpu_caches_y_transferencia',
    ]);
    expect(prepararObra(biblioteca, '00-origen')).toBeNull();
    expect(prepararCarpeta(biblioteca, '00_fuentes_origen')).toBeNull();
  });

  it('una obra añadida tiene página y no cuenta con las de la biblioteca ni con las de su materia', () => {
    const anadida = { edicion: 'la 3.15.3', abierta: '2026-12-22', capitulos: ['enteros'] };
    const enteros = obra({ id: 'enteros-3-15', titulo: 'Integer Objects', anadida });
    const abaco = obra({ id: 'abaco', titulo: 'Ábaco', anadida, carpeta: '00_fuentes_origen' });
    const sumada = bibliotecaDePrueba([origen, turing, enteros, comercial, copia, abaco]);
    expect(obrasPublicables(sumada)).toEqual(obrasPublicables(biblioteca));
    expect(carpetasPublicables(sumada)).toEqual(carpetasPublicables(biblioteca));
    expect(prepararCarpeta(sumada, '01_fundamentos_calculo_y_maquina')?.total).toBe(2);
    expect(compactar(sumada)).toEqual(compactar(biblioteca));
    expect(obrasAnadidas(sumada).map(({ id }) => id)).toEqual(['abaco', 'enteros-3-15']);
    expect(obrasAnadidas(biblioteca)).toEqual([]);
    expect(prepararObra(sumada, 'enteros-3-15')).toMatchObject({
      recurso: { anadida },
      enlaceLocal: null,
      enlaceOficial: 'https://ejemplo.org/enteros-3-15',
      formato: null,
      tamano: null,
    });
  });

  it('prepara una obra con archivo local codificado, hitos, temas, rutas y citas del libro', () => {
    const conexiones = indexarConexiones(
      ['recurso:turing-1936', 'seccion:fundamentos#computabilidad', 'capitulo:introduccion'],
      [
        { desde: 'seccion:fundamentos#computabilidad', hacia: 'recurso:turing-1936', motivo: 'cita' },
        { desde: 'capitulo:introduccion', hacia: 'recurso:turing-1936', motivo: 'menciona' },
      ],
    );
    const pagina = prepararObra(biblioteca, 'turing-1936', {
      base: '/estratos',
      conexiones,
      rotular: (elemento) =>
        elemento === 'seccion:fundamentos#computabilidad'
          ? { titulo: 'Qué se puede calcular', contexto: '1.1 Fundamentos' }
          : null,
    });
    expect(pagina).not.toBeNull();
    expect(pagina?.dePago).toBe(false);
    expect(pagina?.enlaceLocal).toBe(
      '/estratos/documentos/01_fundamentos_calculo_y_maquina/papers/1936%20turing.pdf',
    );
    expect(pagina?.formato).toBe('PDF');
    expect(pagina?.paginas).toBe(36);
    expect(pagina?.tamano).toBe('2,5 MiB');
    expect(pagina?.idioma).toBe('Inglés');
    expect(pagina?.familiaDeLicencia).toBe('Creative Commons BY');
    expect(pagina?.hitos).toEqual([{ id: 'ms-1936-turing', titulo: 'Máquina de Turing', anio: 1936 }]);
    expect(pagina?.temas).toEqual([{ id: 'he-causal', titulo: 'Columna causal' }]);
    expect(pagina?.rutas).toEqual([{ id: 'track-01-base', titulo: 'Ascendente completa' }]);
    expect(pagina?.citas).toEqual([
      {
        elemento: 'seccion:fundamentos#computabilidad',
        titulo: 'Qué se puede calcular',
        contexto: '1.1 Fundamentos',
      },
    ]);
  });

  it('nunca da enlace local a una obra comercial y oculta las referencias a documentos de origen', () => {
    const comercialConArchivo = bibliotecaDePrueba([
      {
        ...comercial,
        archivo: { ruta: 'no/debe.pdf', sha256: 'b'.repeat(64), bytes: 100, formato: 'pdf', paginas: 1 },
      },
      turing,
      origen,
    ]);
    const pagina = prepararObra(comercialConArchivo, 'kr-1988');
    expect(pagina?.dePago).toBe(true);
    expect(pagina?.enlaceLocal).toBeNull();
    expect(pagina?.formato).toBeNull();
    expect(pagina?.paginas).toBeNull();
    expect(pagina?.tamano).toBeNull();
    expect(pagina?.enlaceOficial).toBe('https://ejemplo.org/kr-1988');
    expect(pagina?.prerrequisitos).toEqual([
      { clase: 'obra', id: 'turing-1936', titulo: 'On Computable Numbers' },
      { clase: 'carpeta', id: '02_cpu_caches_y_transferencia', titulo: 'CPU y cachés' },
      { clase: 'saber', texto: 'C básico' },
    ]);
    expect(pagina?.relacionadas).toEqual([
      { id: 'turing-1936', titulo: 'On Computable Numbers', anio: 1936, dePago: false },
    ]);
    expect(pagina?.citas).toEqual([]);
  });

  it('señala el original de una copia y admite obras sin dirección externa', () => {
    const pagina = prepararObra(biblioteca, 'turing-copia');
    expect(pagina?.original).toEqual({ id: 'turing-1936', titulo: 'On Computable Numbers' });
    expect(pagina?.enlaceOficial).toBeNull();
    expect(pagina?.idioma).toBe('Español');
  });

  it('prepara una carpeta con sus obras en orden de lectura y sus conexiones publicables', () => {
    const primera = prepararCarpeta(biblioteca, '01_fundamentos_calculo_y_maquina');
    expect(primera?.filas.map(({ id }) => id)).toEqual(['turing-1936', 'kr-1988']);
    expect(primera?.filas.map(({ anio, edicion }) => [anio, edicion])).toEqual([
      [1936, null],
      [1978, 1988],
    ]);
    expect(primera?.filas.map(({ tipo, dePago }) => [tipo, dePago])).toEqual([
      ['Artículo', false],
      [null, true],
    ]);
    expect(primera?.temas).toEqual([{ id: 'he-causal', titulo: 'Columna causal' }]);
    expect(primera?.total).toBe(2);
    expect(primera?.dePago).toBe(1);
    expect(primera?.entradas.map(({ id }) => id)).toEqual(['turing-1936']);
    expect(primera?.continuaEn).toEqual([{ id: '02_cpu_caches_y_transferencia', titulo: 'CPU y cachés' }]);

    const segunda = prepararCarpeta(biblioteca, '02_cpu_caches_y_transferencia');
    expect(segunda?.prerrequisitos).toEqual([
      { id: '01_fundamentos_calculo_y_maquina', titulo: 'Fundamentos' },
    ]);
  });

  it('las carpetas salen en orden numérico, vengan como vengan', () => {
    const alReves = {
      ...biblioteca,
      hipergrafo: { ...biblioteca.hipergrafo, carpetas: biblioteca.hipergrafo.carpetas.toReversed() },
    };
    expect(carpetasPublicables(alReves).map(({ id }) => id)).toEqual([
      '01_fundamentos_calculo_y_maquina',
      '02_cpu_caches_y_transferencia',
    ]);
  });

  it('es de pago lo que solo existe como referencia comercial y lo que el catálogo llama comercial', () => {
    const libro = obra({ id: 'libro', tipo: 'libro', acceso: 'referencia-comercial' });
    const revista = obra({ id: 'revista', tipo: 'comercial', acceso: 'obra-abierta' });
    const abierto = obra({ id: 'abierto', tipo: 'libro', acceso: 'obra-abierta' });
    const suya = bibliotecaDePrueba([libro, revista, abierto]);
    expect(prepararObra(suya, 'libro')?.dePago).toBe(true);
    expect(prepararObra(suya, 'revista')?.dePago).toBe(true);
    expect(prepararObra(suya, 'abierto')?.dePago).toBe(false);
  });

  it('no enseña como enlace oficial una dirección en blanco', () => {
    const suya = bibliotecaDePrueba([obra({ id: 'sin-enlace', url: '  ' })]);
    expect(prepararObra(suya, 'sin-enlace')?.enlaceOficial).toBeNull();
  });

  it.each([
    ['pdf', 'PDF'],
    ['html', 'HTML'],
    ['txt', 'Texto'],
    ['epub', 'EPUB'],
    ['ps', 'PostScript'],
    ['zip', 'ZIP'],
    ['md', 'Markdown'],
    [' Epub ', 'EPUB'],
    [' djvu ', 'DJVU'],
  ])('el formato «%s» se lee «%s»', (formato, nombre) => {
    const archivo = { ruta: 'a.x', sha256: 'c'.repeat(64), bytes: 1, formato, paginas: null };
    const suya = bibliotecaDePrueba([obra({ id: 'una', archivo })]);
    const pagina = prepararObra(suya, 'una');
    expect(pagina?.formato).toBe(nombre);
    expect(pagina?.enlaceLocal).toBe('/documentos/a.x');
  });

  it('solo enlaza el documento si se ha comprobado que está en esta máquina', () => {
    const archivo = { ruta: 'a.pdf', sha256: 'c'.repeat(64), bytes: 2048, formato: 'pdf', paginas: 7 };
    const obras = [obra({ id: 'una', archivo })];
    const conBiblioteca = prepararObra(bibliotecaDePrueba(obras, 'completa'), 'una');
    const sinBiblioteca = prepararObra(bibliotecaDePrueba(obras, 'instantanea'), 'una');
    expect(conBiblioteca?.enlaceLocal).toBe('/documentos/a.pdf');
    // Lo que se sabe del documento se sigue contando: lo dice el catálogo.
    expect(sinBiblioteca).toEqual({ ...conBiblioteca, enlaceLocal: null });
    expect(sinBiblioteca?.formato).toBe('PDF');
    expect(sinBiblioteca?.paginas).toBe(7);
  });

  it('cada sitio del libro que cita la obra sale una vez, y solo si la cita', () => {
    const conexiones = indexarConexiones(
      ['recurso:turing-1936', 'seccion:calculo#maquina', 'seccion:calculo#limite', 'capitulo:calculo'],
      [
        { desde: 'seccion:calculo#maquina', hacia: 'recurso:turing-1936', motivo: 'cita' },
        { desde: 'capitulo:calculo', hacia: 'recurso:turing-1936', motivo: 'menciona' },
        { desde: 'seccion:calculo#limite', hacia: 'recurso:turing-1936', motivo: 'cita' },
        { desde: 'seccion:calculo#maquina', hacia: 'recurso:turing-1936', motivo: 'cita' },
      ],
    );
    const pagina = prepararObra(biblioteca, 'turing-1936', {
      conexiones,
      rotular: (elemento) => ({ titulo: elemento, contexto: 'Capítulo 1' }),
    });
    expect(pagina?.citas.map(({ elemento }) => elemento).toSorted()).toEqual([
      'seccion:calculo#limite',
      'seccion:calculo#maquina',
    ]);
  });

  it('escribe los tamaños en potencias de 1024 y con un decimal como mucho', () => {
    expect(tamanoLegible(840)).toBe('840 B');
    expect(tamanoLegible(1023)).toBe('1023 B');
    expect(tamanoLegible(1024)).toBe('1 KiB');
    expect(tamanoLegible(1130)).toBe('1,1 KiB');
    expect(tamanoLegible(12_800)).toBe('12,5 KiB');
    expect(tamanoLegible(1024 * 1024)).toBe('1 MiB');
    expect(tamanoLegible(3 * 1024 * 1024 + 60_000)).toBe('3,1 MiB');
  });
});
