import { describe, expect, it } from 'vitest';
import { DATOS } from '../hipergrafo/_pruebas/datos.ts';
import { corregirObras, defectosTrasCorregir } from './correcciones.ts';
import type { CorreccionDeObra } from './correcciones.ts';

const TITULO: CorreccionDeObra = {
  id: 'libro-abierto',
  campo: 'title',
  dice: 'Un libro abierto',
  debeDecir: 'Un libro que se puede compartir',
  motivo: 'La portada lo titula así.',
  prueba: 'Página 1 del PDF.',
};

const obra = (obras: ReturnType<typeof corregirObras>['obras'], id: string) =>
  obras.find((una) => una.id === id);

describe('las correcciones del catálogo', () => {
  it('cambian el dato, dejan el resto como estaba y anotan lo que decía', () => {
    const { obras, anotaciones, problemas } = corregirObras(DATOS.obras, [TITULO]);
    expect(problemas).toEqual([]);
    expect(obras.map((una) => una.id)).toEqual(DATOS.obras.map((una) => una.id));
    expect(obra(obras, 'libro-abierto')).toEqual({
      ...DATOS.obras[1],
      title: 'Un libro que se puede compartir',
    });
    expect(obras.filter((una) => una.id !== 'libro-abierto')).toEqual(
      DATOS.obras.filter((una) => una.id !== 'libro-abierto'),
    );
    expect(anotaciones).toEqual(
      new Map([
        [
          'libro-abierto',
          [
            {
              campo: 'titulo',
              clase: 'contenido',
              decia: 'Un libro abierto',
              motivo: 'La portada lo titula así.',
              fuentes: [],
            },
          ],
        ],
      ]),
    );
  });

  it('corrigen autores, años, licencia, familia de licencia y dirección', () => {
    const comun = { id: 'norma-c', motivo: 'Lo dice el documento.', prueba: 'Portada.' } as const;
    const { obras, anotaciones, problemas } = corregirObras(DATOS.obras, [
      { ...comun, campo: 'authors', dice: ['Ada Pérez'], debeDecir: ['Ada Pérez', 'Luis Gil'] },
      { ...comun, campo: 'year', dice: 2011, debeDecir: 2012 },
      { ...comun, campo: 'first_year', dice: 2011, debeDecir: 2010 },
      { ...comun, campo: 'license', dice: 'ISO/IEC JTC1/SC22/WG14', debeDecir: 'Copyright ISO' },
      {
        ...comun,
        campo: 'license_family',
        dice: 'Official Standards / Vendor Docs',
        debeDecir: 'Proprietary / Copyrighted (Official Free or Reference)',
      },
      { ...comun, campo: 'canonical_url', dice: 'https://example.org/obra', debeDecir: '' },
    ]);
    expect(problemas).toEqual([]);
    expect(obra(obras, 'norma-c')).toMatchObject({
      authors: ['Ada Pérez', 'Luis Gil'],
      year: 2012,
      first_year: 2010,
      license: 'Copyright ISO',
      license_family: 'Proprietary / Copyrighted (Official Free or Reference)',
      canonical_url: '',
    });
    expect(anotaciones.get('norma-c')?.map(({ campo, decia }) => [campo, decia])).toEqual([
      ['autores', 'Ada Pérez'],
      ['anio', '2011'],
      ['anioOriginal', '2011'],
      ['licencia', 'ISO/IEC JTC1/SC22/WG14'],
      ['familiaDeLicencia', 'Official Standards / Vendor Docs'],
      ['url', 'https://example.org/obra'],
    ]);
  });

  it('separan de la obra un archivo que es otro documento', () => {
    const { obras, anotaciones } = corregirObras(DATOS.obras, [
      {
        id: 'libro-abierto',
        campo: 'local_path',
        dice: '01_fundamentos_calculo_y_maquina/libros/abierto.pdf',
        debeDecir: null,
        motivo: 'El PDF guardado es un artículo de matemáticas sin relación.',
        prueba: 'Página 1 del PDF.',
      },
    ]);
    expect(obra(obras, 'libro-abierto')?.local_path).toBeNull();
    expect(anotaciones.get('libro-abierto')?.[0]).toMatchObject({
      campo: 'archivo',
      decia: '01_fundamentos_calculo_y_maquina/libros/abierto.pdf',
    });
  });

  it('no aplican una fila cuyo dato original ya no es el del catálogo', () => {
    const { obras, anotaciones, problemas } = corregirObras(DATOS.obras, [
      { ...TITULO, dice: 'Un libro cerrado' },
      { ...TITULO, id: 'norma-c', campo: 'authors', dice: ['Otra Persona'], debeDecir: ['Ada Pérez'] },
    ]);
    expect(problemas).toEqual([
      'La corrección de «libro-abierto».title ya no corresponde: el catálogo dice «Un libro abierto».',
      'La corrección de «norma-c».authors ya no corresponde: el catálogo dice «Ada Pérez».',
    ]);
    expect(obras).toEqual(DATOS.obras);
    expect(anotaciones.size).toBe(0);
  });

  it('rechazan filas sobre obras que no existen, repetidas o que no cambian nada', () => {
    const { problemas } = corregirObras(DATOS.obras, [
      { ...TITULO, id: 'no-existe' },
      TITULO,
      TITULO,
      { ...TITULO, id: 'norma-c', dice: 'Borrador de la norma de C', debeDecir: 'Borrador de la norma de C' },
    ]);
    expect(problemas).toEqual([
      'La corrección de «libro-abierto».title aparece 2 veces.',
      'La corrección de «no-existe».title nombra una obra que no está en el catálogo.',
      'La corrección de «norma-c».title no cambia nada.',
    ]);
  });

  it('la licencia de una copia se corrige en su original', () => {
    const { problemas } = corregirObras(DATOS.obras, [
      {
        id: 'libro-abierto-copia',
        campo: 'license',
        dice: 'Copyright del autor',
        debeDecir: 'CC BY 4.0',
        motivo: 'Es el mismo archivo.',
        prueba: 'Página 2.',
      },
      {
        id: 'libro-abierto-copia',
        campo: 'license_family',
        dice: 'Proprietary / Copyrighted (Official Free or Reference)',
        debeDecir: 'Creative Commons BY',
        motivo: 'Es el mismo archivo.',
        prueba: 'Página 2.',
      },
    ]);
    expect(problemas).toEqual([
      'La corrección de «libro-abierto-copia».license va en su original, «libro-abierto»: una copia toma su licencia.',
      'La corrección de «libro-abierto-copia».license_family va en su original, «libro-abierto»: una copia toma su licencia.',
    ]);
  });
});

describe('tras corregir', () => {
  const trasCorregir = (filas: readonly CorreccionDeObra[]) =>
    defectosTrasCorregir(corregirObras(DATOS.obras, filas));
  const comun = { id: 'libro-abierto', motivo: 'Lo dice la portada.', prueba: 'Página 1.' } as const;

  it('no hay nada que objetar a unos años posibles, ni siquiera iguales', () => {
    expect(trasCorregir([{ ...comun, campo: 'year', dice: 1990, debeDecir: 1985 }])).toEqual([]);
    expect(trasCorregir([])).toEqual([]);
  });

  it('una edición no puede ser anterior a la primera', () => {
    expect(trasCorregir([{ ...comun, campo: 'year', dice: 1990, debeDecir: 1984 }])).toEqual([
      'Tras corregirla, «libro-abierto» es de 1984 y se publicó por primera vez en 1985.',
    ]);
  });

  it('una obra que pierde su archivo no lo deja en su copia, ni al revés', () => {
    const original: CorreccionDeObra = {
      ...comun,
      campo: 'local_path',
      dice: '01_fundamentos_calculo_y_maquina/libros/abierto.pdf',
      debeDecir: null,
    };
    const copia: CorreccionDeObra = {
      ...original,
      id: 'libro-abierto-copia',
      dice: '07_c_y_cpp_estandares_y_modelo_de_objetos/libros/abierto.pdf',
    };
    expect(trasCorregir([original])).toEqual([
      '«libro-abierto» se queda sin archivo y «libro-abierto-copia», que tiene el mismo, no.',
    ]);
    expect(trasCorregir([copia])).toEqual([
      '«libro-abierto-copia» se queda sin archivo y «libro-abierto», que tiene el mismo, no.',
    ]);
    expect(trasCorregir([original, copia])).toEqual([]);
  });

  it('no repite los defectos que ya traía el catálogo', () => {
    const [primera, ...resto] = DATOS.obras;
    if (primera === undefined) throw new Error('Faltan los datos de prueba.');
    const obras = [{ ...primera, first_year: primera.year + 1 }, ...resto];
    expect(defectosTrasCorregir(corregirObras(obras, []))).toEqual([]);
  });
});
