import { describe, expect, it } from 'vitest';
import type { Recurso } from '../catalogo/recurso.ts';
import { traducirCatalogo } from '../catalogo/traducir.ts';
import { DATOS } from './_pruebas/datos.ts';
import type { Hipergrafo } from './hipergrafo.ts';
import { traducirGrafo } from './traducir.ts';
import { identificadoresALaVista } from './visibles.ts';

const { hipergrafo } = traducirGrafo(DATOS);
const { recursos } = traducirCatalogo(DATOS.obras, {
  accesos: new Map([['norma-c', { acceso: 'borrador-de-norma', motivo: 'Lo dice su portada.' }]]),
  prerrequisitos: new Map([['c_basico', { clase: 'saber', texto: 'C básico' }]]),
  fichas: [],
});

const conRecurso = (id: string, cambios: Partial<Recurso>): ReadonlyMap<string, Recurso> => {
  const recurso = recursos.get(id);
  if (recurso === undefined) throw new Error(id);
  return new Map([...recursos, [id, { ...recurso, ...cambios }]]);
};

describe('lo que lee el lector', () => {
  it('no enseña ningún identificador en datos limpios', () => {
    expect(identificadoresALaVista(recursos, hipergrafo)).toEqual([]);
  });

  it('señala cada identificador del grafo o del catálogo que asoma en un texto de una obra', () => {
    const sucios = conRecurso('libro-abierto', {
      titulo: 'Sobre ms-1990-abierto',
      autores: ['he-tema'],
      temas: ['track-01-prueba'],
      licencia: 'Ver e-001',
      familiaDeLicencia: 'Ver e-002',
      porQueEsencial: 'Va con norma-c.',
      resumen: 'Es de 01_fundamentos_calculo_y_maquina.',
      prerrequisitos: [{ clase: 'saber', texto: 'Leer parcial-y' }],
    });
    expect(identificadoresALaVista(sucios, hipergrafo)).toEqual([
      '«libro-abierto».titulo enseña al lector el identificador «ms-1990-abierto».',
      '«libro-abierto».autores enseña al lector el identificador «he-tema».',
      '«libro-abierto».temas enseña al lector el identificador «track-01-prueba».',
      '«libro-abierto».licencia enseña al lector el identificador «e-001».',
      '«libro-abierto».familiaDeLicencia enseña al lector el identificador «e-002».',
      '«libro-abierto».porQueEsencial enseña al lector el identificador «norma-c».',
      '«libro-abierto».resumen enseña al lector el identificador «01_fundamentos_calculo_y_maquina».',
      '«libro-abierto».prerrequisitos enseña al lector el identificador «parcial-y».',
    ]);
  });

  it('revisa cada texto del grafo', () => {
    const [hito] = hipergrafo.hitos;
    const [arista] = hipergrafo.aristas;
    const [hiperarista] = hipergrafo.hiperaristas;
    const [ruta] = hipergrafo.rutas;
    const [carpeta] = hipergrafo.carpetas;
    if (!hito || !arista || !hiperarista || !ruta || !carpeta) throw new Error('faltan datos de prueba');
    const ver = (id: string): string => `ver ${id}`;
    const sucio: Hipergrafo = {
      hitos: [
        {
          ...hito,
          titulo: ver('norma-c'),
          era: ver('norma-c'),
          arco: ver('norma-c'),
          problemaPrevio: ver('norma-c'),
          mecanismo: ver('norma-c'),
          queResolvio: ver('norma-c'),
          nuevoLimite: ver('norma-c'),
          fechas: { norma: { anio: 1990, que: ver('norma-c'), cita: { recurso: 'norma-c', lugar: 'p. 1' } } },
        },
      ],
      aristas: [{ ...arista, porQue: ver('norma-c') }],
      hiperaristas: [{ ...hiperarista, titulo: ver('norma-c'), tema: ver('norma-c') }],
      rutas: [{ ...ruta, titulo: ver('norma-c'), nivel: ver('norma-c'), descripcion: ver('norma-c') }],
      carpetas: [{ ...carpeta, titulo: ver('norma-c'), pilar: ver('norma-c'), descripcion: ver('norma-c') }],
    };
    expect(identificadoresALaVista(recursos, sucio).map((problema) => problema.split(' enseña')[0])).toEqual([
      `«${hito.id}».titulo`,
      `«${hito.id}».era`,
      `«${hito.id}».arco`,
      `«${hito.id}».problemaPrevio`,
      `«${hito.id}».mecanismo`,
      `«${hito.id}».queResolvio`,
      `«${hito.id}».nuevoLimite`,
      `«${hito.id}».fechas`,
      `«${arista.id}».porQue`,
      `«${hiperarista.id}».titulo`,
      `«${hiperarista.id}».tema`,
      `«${ruta.id}».titulo`,
      `«${ruta.id}».nivel`,
      `«${ruta.id}».descripcion`,
      `«${carpeta.id}».titulo`,
      `«${carpeta.id}».pilar`,
      `«${carpeta.id}».descripcion`,
    ]);
  });

  it('no confunde con un identificador lo que solo se le parece', () => {
    const parecidos = conRecurso('libro-abierto', {
      resumen: 'Base-128, e-0011, Xnorma-c, norma-cpp, ms-1990-abierto2 y 01_fundamentos_calculo.',
    });
    expect(identificadoresALaVista(parecidos, hipergrafo)).toEqual([]);
  });

  it('cuenta cada identificador una vez por texto', () => {
    const repetido = conRecurso('libro-abierto', { resumen: 'norma-c y norma-c' });
    expect(identificadoresALaVista(repetido, hipergrafo)).toEqual([
      '«libro-abierto».resumen enseña al lector el identificador «norma-c».',
    ]);
  });
});
