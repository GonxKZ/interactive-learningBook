import { describe, expect, it } from 'vitest';
import { conHito, DATOS, HITO_ABIERTO } from './_pruebas/datos.ts';
import { corregirTextos } from './textos.ts';
import type { CorreccionDeContenido, TextosDelGrafo } from './textos.ts';

const ortografia = (filas: Readonly<Record<string, Readonly<Record<string, string>>>>): TextosDelGrafo =>
  new Map(Object.entries(filas).map(([id, campos]) => [id, new Map(Object.entries(campos))]));

const NADA = ortografia({});

const LIMITE: CorreccionDeContenido = {
  id: 'ms-1990-abierto',
  campo: 'new_limit_or_cost',
  clase: 'contenido',
  dice: 'Hay que citar al autor',
  debeDecir: 'Hay que citar a la autora',
  motivo: 'El libro lo firma una autora.',
  fuentes: ['libro-abierto'],
};
const LIMITE_EN_LA_ARISTA: CorreccionDeContenido = {
  ...LIMITE,
  id: 'e-001',
  campo: 'rationale',
  dice: '[Libros abiertos] Hay que citar al autor -> Un encargo escrito',
  debeDecir: '[Libros abiertos] Hay que citar a la autora -> Un encargo escrito',
};

const SOLO_VECINOS: CorreccionDeContenido = {
  id: 'e-001',
  campo: 'type',
  clase: 'contenido',
  dice: 'problem_to_solution',
  debeDecir: 'related_topic',
  motivo: 'Van seguidos en la lista de su tema.',
  fuentes: [],
};

describe('la ortografía del grafo', () => {
  it('sustituye cada texto por su versión con tildes', () => {
    const capas = ortografia({
      'ms-1990-abierto': { previous_problem: 'Los libros no se podían compartir' },
      '01_fundamentos_calculo_y_maquina': { title: 'Fundamentos de cálculo' },
    });
    const { datos, problemas } = corregirTextos(DATOS, capas, []);
    expect(problemas).toEqual([]);
    expect(datos.hitos[0]?.previous_problem).toBe('Los libros no se podían compartir');
    expect(datos.carpetas[1]?.title).toBe('Fundamentos de cálculo');
    expect(datos.hitos[0]?.title).toBe(HITO_ABIERTO.title);
  });

  it('corrige cada clase de elemento por sus campos de texto', () => {
    const capas = ortografia({
      'ms-1990-abierto': {
        title: 'Ún libro que se puede compartir',
        era: '1980-1999: Sistemás modernos',
        evolutionary_arc: 'Libros abiértos',
        mechanism_or_pattern: 'Licencia abiérta',
        what_it_solved: 'Cualquiera puéde leerlo',
      },
      'e-001': { rationale: '[Libros abiértos] Hay que citar al autor -> Un encargo escrito' },
      'e-002': { rationale: 'La aritmética va antes' },
      'he-tema': { title: 'Ún tema transversal', theme: 'Lo que cruza cárpetas' },
      'track-01-prueba': { title: 'Ruta 1: de abajo arriba', description: 'Úna ruta de prueba' },
      '07_c_y_cpp_estandares_y_modelo_de_objetos': { description: 'Normas y modelo de objétos' },
    });
    const { datos, problemas } = corregirTextos(DATOS, capas, []);
    expect(problemas).toEqual([]);
    expect(datos.hitos[0]).toMatchObject({
      title: 'Ún libro que se puede compartir',
      era: '1980-1999: Sistemás modernos',
      evolutionary_arc: 'Libros abiértos',
      mechanism_or_pattern: 'Licencia abiérta',
      what_it_solved: 'Cualquiera puéde leerlo',
    });
    expect(datos.aristas[1]?.rationale).toBe('La aritmética va antes');
    expect(datos.hiperaristas[0]).toMatchObject({
      title: 'Ún tema transversal',
      theme: 'Lo que cruza cárpetas',
    });
    expect(datos.rutas[0]).toMatchObject({ description: 'Úna ruta de prueba' });
    expect(datos.carpetas[2]?.description).toBe('Normas y modelo de objétos');
  });

  it('no deja cambiar más que tildes, eñes y diéresis, y dice dónde falla', () => {
    const capas = ortografia({
      'ms-1990-abierto': {
        what_it_solved: 'Cualquiera puede leerla',
        new_limit_or_cost: '¿Hay que citar al autor',
      },
    });
    expect(corregirTextos(DATOS, capas, []).problemas).toEqual([
      'La ortografía de «ms-1990-abierto».what_it_solved cambia, quita o añade un carácter: «uede leerlo» pasa a «uede leerla».',
      'La ortografía de «ms-1990-abierto».new_limit_or_cost cambia, quita o añade un carácter: «Hay que ci» pasa a «¿Hay que c».',
    ]);
  });

  it('no corrige elementos ni campos que no existen', () => {
    const capas = ortografia({
      'ms-0000-nada': { title: 'Nada' },
      'ms-1990-abierto': { category: 'libró', id: 'ms-1990-abiérto' },
      'e-001': { type: 'próblem' },
    });
    expect(corregirTextos(DATOS, capas, []).problemas).toEqual([
      'La ortografía corrige «ms-0000-nada», que no está en el grafo.',
      'La ortografía corrige «ms-1990-abierto».category, que no es un texto para el lector.',
      'La ortografía corrige «ms-1990-abierto».id, que no es un texto para el lector.',
      'La ortografía corrige «e-001».type, que no es un texto para el lector.',
    ]);
  });
});

describe('las correcciones de contenido', () => {
  it('sustituyen el texto entero y quedan anotadas en su elemento', () => {
    const { datos, correcciones, problemas } = corregirTextos(DATOS, NADA, [LIMITE]);
    expect(problemas).toEqual([]);
    expect(datos.hitos[0]?.new_limit_or_cost).toBe('Hay que citar a la autora');
    expect(correcciones.get('ms-1990-abierto')).toEqual([
      {
        campo: 'nuevoLimite',
        clase: 'contenido',
        decia: 'Hay que citar al autor',
        motivo: 'El libro lo firma una autora.',
        fuentes: ['libro-abierto'],
      },
    ]);
  });

  it('llegan solas a las aristas que repiten el texto del hito, y quedan anotadas en ellas', () => {
    const { datos, correcciones } = corregirTextos(DATOS, NADA, [LIMITE]);
    expect(datos.aristas[0]?.rationale).toBe(
      '[Libros abiertos] Hay que citar a la autora -> Un encargo escrito',
    );
    expect(correcciones.get('e-001')).toEqual([
      {
        campo: 'porQue',
        clase: 'contenido',
        decia: '[Libros abiertos] Hay que citar al autor -> Un encargo escrito',
        motivo: 'El libro lo firma una autora.',
        fuentes: ['libro-abierto'],
      },
    ]);
    expect(datos.aristas[1]?.rationale).toBe('La aritmetica va antes');
    expect(correcciones.has('e-002')).toBe(false);
  });

  it('también la ortografía de un hito llega a sus aristas', () => {
    const capas = ortografia({
      'ms-1990-abierto': { evolutionary_arc: 'Libros abiértos' },
      'ms-2026-origen': { mechanism_or_pattern: 'Un encargo escrító' },
    });
    const { datos, correcciones, problemas } = corregirTextos(DATOS, capas, []);
    expect(problemas).toEqual([]);
    expect(datos.aristas[0]?.rationale).toBe(
      '[Libros abiértos] Hay que citar al autor -> Un encargo escrító',
    );
    expect(correcciones.size).toBe(0);
  });

  it('no se escriben sobre una arista que repite los textos de sus hitos', () => {
    expect(corregirTextos(DATOS, NADA, [LIMITE_EN_LA_ARISTA]).problemas).toEqual([
      'La corrección de «e-001».rationale va en los hitos: la arista repite sus textos y se corrige con ellos.',
    ]);
  });

  it('mandan sobre la ortografía del mismo campo', () => {
    const capas = ortografia({ 'ms-1990-abierto': { new_limit_or_cost: 'Hay qué citar al autor' } });
    const { datos } = corregirTextos(DATOS, capas, [LIMITE]);
    expect(datos.hitos[0]?.new_limit_or_cost).toBe('Hay que citar a la autora');
  });

  it('dejan de valer si el grafo ya no dice lo que corregían', () => {
    const datos = conHito('ms-1990-abierto', { new_limit_or_cost: 'Hay que citar a quien lo escribió' });
    expect(corregirTextos(datos, NADA, [LIMITE]).problemas).toEqual([
      'La corrección de «ms-1990-abierto».new_limit_or_cost ya no corresponde: el grafo dice «Hay que citar a quien lo escribió».',
    ]);
  });

  it('no sirven para poner tildes, que es cosa de la ortografía', () => {
    const fila = { ...LIMITE, debeDecir: 'Hay qué citar al autor' };
    expect(corregirTextos(DATOS, NADA, [fila]).problemas).toEqual([
      'La corrección de «ms-1990-abierto».new_limit_or_cost solo pone tildes, eñes o diéresis: va en la ortografía.',
    ]);
  });

  it('si son de contenido, citan una obra que lo demuestra y que existe', () => {
    const sinFuente = { ...LIMITE, fuentes: [] };
    const fuenteRota = {
      ...LIMITE,
      campo: 'title',
      dice: HITO_ABIERTO.title,
      debeDecir: 'Otro título',
      fuentes: ['no-existe'],
    };
    expect(corregirTextos(DATOS, NADA, [sinFuente, fuenteRota]).problemas).toEqual([
      'La corrección de «ms-1990-abierto».new_limit_or_cost es de contenido y no cita la obra que lo demuestra.',
      'La corrección de «ms-1990-abierto».title cita «no-existe», que no está en el catálogo.',
    ]);
  });

  it('una errata puede corregirse sin fuente', () => {
    const errata: CorreccionDeContenido = { ...LIMITE, clase: 'errata', fuentes: [] };
    const { problemas, correcciones } = corregirTextos(DATOS, NADA, [errata]);
    expect(problemas).toEqual([]);
    expect(correcciones.get('ms-1990-abierto')?.[0]?.clase).toBe('errata');
  });

  it('dicen que dos hitos solo van seguidos en una lista, y entonces no se lee una causa', () => {
    const capas = ortografia({ 'ms-1990-abierto': { evolutionary_arc: 'Libros abiértos' } });
    const { datos, correcciones, problemas } = corregirTextos(DATOS, capas, [SOLO_VECINOS]);
    expect(problemas).toEqual([]);
    expect(datos.aristas[0]?.type).toBe('related_topic');
    expect(datos.aristas[0]?.rationale).toBe('Van seguidos en la lista «Libros abiértos».');
    expect(datos.aristas[1]?.type).toBe('prerequisite');
    expect(correcciones.get('e-001')).toEqual([
      {
        campo: 'tipo',
        clase: 'contenido',
        decia: 'problem_to_solution',
        motivo: SOLO_VECINOS.motivo,
        fuentes: [],
      },
    ]);
  });

  it('escriben la razón de los que sí son causa, y citan la obra que lo cuenta', () => {
    const razon: CorreccionDeContenido = {
      ...LIMITE_EN_LA_ARISTA,
      debeDecir: 'El encargo sale de no poder compartir el libro',
    };
    const { datos, problemas } = corregirTextos(DATOS, NADA, [LIMITE, razon]);
    expect(problemas).toEqual([]);
    expect(datos.aristas[0]).toMatchObject({ type: 'problem_to_solution', rationale: razon.debeDecir });
    expect(corregirTextos(DATOS, NADA, [{ ...razon, fuentes: [] }]).problemas).toEqual([
      'La corrección de «e-001».rationale es de contenido y no cita la obra que lo demuestra.',
    ]);
  });

  it('cualquier otro cambio de tipo cita su obra y usa un tipo que existe', () => {
    const influencia = { ...SOLO_VECINOS, debeDecir: 'historical_influence' };
    const escritaAMano = { ...SOLO_VECINOS, id: 'e-002', dice: 'prerequisite' };
    expect(corregirTextos(DATOS, NADA, [influencia, escritaAMano]).problemas).toEqual([
      'La corrección de «e-001».type es de contenido y no cita la obra que lo demuestra.',
      'La corrección de «e-002».type es de contenido y no cita la obra que lo demuestra.',
    ]);
    const conObra = corregirTextos(DATOS, NADA, [{ ...influencia, fuentes: ['libro-abierto'] }]);
    expect(conObra.problemas).toEqual([]);
    expect(conObra.datos.aristas[0]?.type).toBe('historical_influence');
    const inventado = { ...SOLO_VECINOS, debeDecir: 'vecinos' };
    const deOtroTipo = { ...SOLO_VECINOS, dice: 'prerequisite' };
    const deUnHito = { ...SOLO_VECINOS, id: 'ms-1990-abierto' };
    expect(corregirTextos(DATOS, NADA, [inventado]).problemas[0]).toMatch(
      /^La corrección de «e-001»\.type pone «vecinos», y los tipos son prerequisite, .*, related_topic\.$/u,
    );
    expect(corregirTextos(DATOS, NADA, [deOtroTipo, deUnHito]).problemas).toEqual([
      'La corrección de «e-001».type ya no corresponde: el grafo dice «problem_to_solution».',
      'La corrección de «ms-1990-abierto».type apunta a algo que no es un texto para el lector.',
    ]);
  });

  it('no se repiten ni apuntan a lo que no existe', () => {
    const filas = [LIMITE, LIMITE, { ...LIMITE, id: 'ms-0000-nada' }, { ...LIMITE, campo: 'year' }];
    expect(corregirTextos(DATOS, NADA, filas).problemas).toEqual([
      'La corrección de «ms-1990-abierto».new_limit_or_cost aparece 2 veces.',
      'La corrección de «ms-0000-nada».new_limit_or_cost apunta a algo que no está en el grafo.',
      'La corrección de «ms-1990-abierto».year apunta a algo que no es un texto para el lector.',
    ]);
  });

  it('corrigen también aristas que no repiten textos, hiperaristas, rutas y carpetas', () => {
    const filas: readonly CorreccionDeContenido[] = [
      {
        ...LIMITE,
        id: 'e-002',
        campo: 'rationale',
        dice: 'La aritmetica va antes',
        debeDecir: 'La lógica va antes',
      },
      {
        ...LIMITE,
        id: 'he-tema',
        campo: 'theme',
        dice: 'Lo que cruza carpetas',
        debeDecir: 'Lo que une carpetas',
      },
      {
        ...LIMITE,
        id: 'track-01-prueba',
        campo: 'title',
        dice: 'Ruta 1: de abajo arriba',
        debeDecir: 'Ruta 1: desde abajo',
      },
    ];
    const { datos, correcciones, problemas } = corregirTextos(DATOS, NADA, filas);
    expect(problemas).toEqual([]);
    expect(datos.aristas[1]?.rationale).toBe('La lógica va antes');
    expect(datos.hiperaristas[0]?.theme).toBe('Lo que une carpetas');
    expect(datos.rutas[0]?.title).toBe('Ruta 1: desde abajo');
    expect([...correcciones.keys()]).toEqual(['e-002', 'he-tema', 'track-01-prueba']);
  });
});
