import { describe, expect, it } from 'vitest';
import { DATOS, SHA_B } from '../hipergrafo/_pruebas/datos.ts';
import { traducirCatalogo } from './traducir.ts';
import type { CorreccionesDelCatalogo, FichaEscrita } from './traducir.ts';

const CORRECCIONES: CorreccionesDelCatalogo = {
  accesos: new Map([['norma-c', { acceso: 'borrador-de-norma', motivo: 'Es el borrador N1570.' }]]),
  prerrequisitos: new Map([
    ['c_basico', { clase: 'saber', texto: 'C básico' }],
    ['libro-abierto-c', { clase: 'obra', id: 'norma-c' }],
  ]),
  fichas: [],
};

const FICHA: FichaEscrita = {
  id: 'libro-abierto',
  carpeta: '01',
  resumen: 'Cuenta cómo se *comparte* un libro.',
  porQueImporta: 'Explica `cp` con un ejemplo.',
};

describe('la traducción del catálogo al dominio', () => {
  const { recursos, sinFicha, problemas } = traducirCatalogo(DATOS.obras, CORRECCIONES);

  it('no pierde ninguna obra ni encuentra problemas en datos coherentes', () => {
    expect(problemas).toEqual([]);
    expect([...recursos.keys()]).toEqual(DATOS.obras.map((obra) => obra.id));
  });

  it('traduce cada campo de una obra con archivo', () => {
    expect(recursos.get('libro-abierto')).toEqual({
      id: 'libro-abierto',
      titulo: 'Un libro abierto',
      autores: ['Ada Pérez'],
      anio: 1990,
      anioOriginal: 1985,
      tipo: 'libro',
      carpeta: '01_fundamentos_calculo_y_maquina',
      temas: ['prueba'],
      nivel: 'intermedio',
      idioma: 'en',
      url: 'https://example.org/obra',
      archivo: {
        ruta: '01_fundamentos_calculo_y_maquina/libros/abierto.pdf',
        sha256: SHA_B,
        bytes: 2000,
        formato: 'pdf',
        paginas: 10,
      },
      copiaDe: null,
      acceso: 'obra-abierta',
      licencia: 'CC BY 4.0',
      familiaDeLicencia: 'Creative Commons BY',
      porQueEsencial: 'Por qué la eligió el catálogo.',
      resumen: 'Resumen del catálogo.',
      prerrequisitos: [
        { clase: 'saber', texto: 'C básico' },
        { clase: 'saber', texto: 'Algo de aritmética' },
      ],
      relacionados: ['norma-c'],
      hiperaristas: ['he-tema'],
      hitos: ['ms-1990-abierto'],
      rutas: ['track-01-prueba'],
    });
  });

  it('una copia apunta a su original y toma de ella el acceso y la licencia', () => {
    expect(recursos.get('libro-abierto-copia')).toMatchObject({
      copiaDe: 'libro-abierto',
      acceso: 'obra-abierta',
      licencia: 'CC BY 4.0',
      familiaDeLicencia: 'Creative Commons BY',
      carpeta: '07_c_y_cpp_estandares_y_modelo_de_objetos',
      archivo: { ruta: '07_c_y_cpp_estandares_y_modelo_de_objetos/libros/abierto.pdf' },
    });
  });

  it('una referencia comercial no tiene archivo', () => {
    expect(recursos.get('comercial-x')).toMatchObject({
      archivo: null,
      acceso: 'referencia-comercial',
      tipo: 'comercial',
    });
  });

  it('traduce los tipos y los niveles', () => {
    expect(recursos.get('norma-c')).toMatchObject({
      tipo: 'especificacion',
      nivel: 'consulta',
      acceso: 'borrador-de-norma',
    });
    expect(recursos.get('parcial-y')).toMatchObject({
      tipo: 'curso',
      nivel: 'introductorio',
      archivo: { paginas: null },
    });
    expect(recursos.get('origen-a')).toMatchObject({
      autores: [],
      url: '',
      idioma: 'es',
      acceso: 'documento-de-origen',
    });
    const articulo = traducirCatalogo(
      DATOS.obras.map((obra) =>
        obra.id === 'parcial-y' ? { ...obra, category: 'paper', level: 'avanzado' } : obra,
      ),
      CORRECCIONES,
    );
    expect(articulo.recursos.get('parcial-y')).toMatchObject({ tipo: 'articulo', nivel: 'avanzado' });
  });

  it('usa el texto del catálogo en las obras sin ficha y las cuenta', () => {
    expect(sinFicha).toEqual(DATOS.obras.map((obra) => obra.id));
  });

  it('usa la ficha reescrita cuando la hay', () => {
    const conFicha = traducirCatalogo(DATOS.obras, { ...CORRECCIONES, fichas: [FICHA] });
    expect(conFicha.problemas).toEqual([]);
    expect(conFicha.recursos.get('libro-abierto')).toMatchObject({
      resumen: 'Cuenta cómo se *comparte* un libro.',
      porQueEsencial: 'Explica `cp` con un ejemplo.',
    });
    expect(conFicha.sinFicha).not.toContain('libro-abierto');
    expect(conFicha.sinFicha).toHaveLength(DATOS.obras.length - 1);
  });

  it('rechaza las fichas que no encajan', () => {
    const fichas: readonly FichaEscrita[] = [
      FICHA,
      FICHA,
      { ...FICHA, id: 'no-existe' },
      { ...FICHA, id: 'norma-c', carpeta: '04' },
      { ...FICHA, id: 'parcial-y', resumen: 'Un `código sin cerrar.' },
      { ...FICHA, id: 'comercial-x', carpeta: '07', porQueImporta: 'Un *énfasis sin cerrar.' },
    ];
    expect(traducirCatalogo(DATOS.obras, { ...CORRECCIONES, fichas }).problemas).toEqual([
      'La ficha de «libro-abierto» está escrita 2 veces.',
      'La ficha de «no-existe», en el archivo 01, no corresponde a ninguna obra.',
      'La ficha de «norma-c» está en el archivo 04 y la obra es de 07_c_y_cpp_estandares_y_modelo_de_objetos.',
      'La ficha de «parcial-y» tiene mal el marcado del resumen: falta un acento grave para cerrar el código.',
      'La ficha de «comercial-x» tiene mal el marcado de «porQueImporta»: falta «*» para cerrar; un asterisco suelto se escribe \\*.',
    ]);
  });

  it('reúne los problemas de los accesos y de los prerrequisitos', () => {
    const { problemas: todos } = traducirCatalogo(DATOS.obras, {
      ...CORRECCIONES,
      accesos: new Map(),
      prerrequisitos: new Map(),
    });
    expect(todos).toEqual([
      '«norma-c»: el catálogo la llama «borrador_estandar_publico», que puede ser un borrador de norma o una propuesta; la tabla de accesos tiene que decir cuál.',
      '«libro-abierto»: el prerrequisito «c_basico» parece el identificador de una obra que no existe; la tabla de prerrequisitos tiene que decir qué es.',
      '«libro-abierto-copia»: el prerrequisito «libro-abierto-c» parece el identificador de una obra que no existe; la tabla de prerrequisitos tiene que decir qué es.',
    ]);
  });
});
