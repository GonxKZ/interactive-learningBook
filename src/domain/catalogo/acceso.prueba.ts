import { describe, expect, it } from 'vitest';
import { ABIERTO, COMERCIAL, COPIA, DATOS, NORMA, ORIGEN, PARCIAL } from '../hipergrafo/_pruebas/datos.ts';
import { accesoSegunLaRegla, clasificarAccesos } from './acceso.ts';
import type { DecisionDeAcceso } from './acceso.ts';
import type { ObraOriginal } from './original.ts';

const borrador: DecisionDeAcceso = { acceso: 'borrador-de-norma', motivo: 'Es el borrador N1570.' };
const sinDecision = undefined;

describe('la regla del ADR 0003, en su orden', () => {
  it('1. un documento de origen lo es aunque la tabla diga otra cosa', () => {
    expect(accesoSegunLaRegla(ORIGEN, borrador)).toBe('documento-de-origen');
  });

  it('2. una referencia comercial lo es aunque diga que es gratuita en parte', () => {
    const obra = { ...COMERCIAL, access_type: 'recurso_parcialmente_gratuito' };
    expect(accesoSegunLaRegla(obra, borrador)).toBe('referencia-comercial');
  });

  it.each([
    'Recurso parcialmente gratuito: capítulos, muestras, diapositivas o laboratorios',
    'parcial_gratuito',
    'partial_free_sample',
    'recurso_parcialmente_gratuito',
  ])('3. «%s» la hace gratuita en parte, antes que la tabla y que la licencia', (expresion) => {
    expect(accesoSegunLaRegla({ ...PARCIAL, access_type: expresion }, borrador)).toBe(
      'parcialmente-gratuita',
    );
  });

  it('4. la tabla manda sobre la licencia y sobre el grupo', () => {
    expect(accesoSegunLaRegla(NORMA, borrador)).toBe('borrador-de-norma');
    expect(accesoSegunLaRegla(ABIERTO, { acceso: 'propuesta', motivo: 'Papel del comité.' })).toBe(
      'propuesta',
    );
  });

  it.each([
    'Apache-2.0',
    'BSD / ISC',
    'CC0 / Public Domain',
    'Creative Commons BY',
    'Creative Commons BY-NC',
    'Creative Commons BY-SA',
    'GNU GPL / GFDL',
    'MIT',
    'MIT / Apache-2.0 Dual',
    'Creative Commons BY-ND',
    'Otra licencia abierta',
  ] as const)('5. la familia «%s» la hace abierta, aunque sea documentación oficial', (familia) => {
    expect(accesoSegunLaRegla({ ...NORMA, license_family: familia }, sinDecision)).toBe('obra-abierta');
  });

  it('6. sin licencia abierta, lo que el catálogo agrupa como oficial es documentación oficial', () => {
    expect(accesoSegunLaRegla(NORMA, sinDecision)).toBe('documentacion-oficial');
  });

  it.each([
    'Author-Authorized Free Distribution',
    'Official Standards / Vendor Docs',
    'Proprietary / Copyrighted (Official Free or Reference)',
  ] as const)('7. con «%s» y fuera de los grupos anteriores es copia autorizada', (familia) => {
    const obra: ObraOriginal = { ...ABIERTO, license_family: familia };
    expect(accesoSegunLaRegla(obra, sinDecision)).toBe('copia-autorizada');
  });

  it('una obra que el catálogo agrupa entre las abiertas sin licencia para compartirla no es abierta', () => {
    const obra: ObraOriginal = { ...ABIERTO, license_family: 'Author-Authorized Free Distribution' };
    expect(obra.access_group).toBe('open_licensed_book_or_work');
    expect(accesoSegunLaRegla(obra, sinDecision)).toBe('copia-autorizada');
  });
});

describe('el acceso de todas las obras', () => {
  const tabla = new Map([['norma-c', borrador]]);

  it('aplica la regla a cada obra y la tabla a las que la piden', () => {
    const { accesos, problemas } = clasificarAccesos(DATOS.obras, tabla);
    expect(problemas).toEqual([]);
    expect(Object.fromEntries(accesos)).toEqual({
      'comercial-x': 'referencia-comercial',
      'libro-abierto': 'obra-abierta',
      'libro-abierto-copia': 'obra-abierta',
      'norma-c': 'borrador-de-norma',
      'origen-a': 'documento-de-origen',
      'parcial-y': 'parcialmente-gratuita',
    });
  });

  it('da a cada copia el acceso de su original, aunque el catálogo le ponga otra licencia', () => {
    expect(COPIA.license_family).toBe('Proprietary / Copyrighted (Official Free or Reference)');
    expect(clasificarAccesos(DATOS.obras, tabla).accesos.get('libro-abierto-copia')).toBe('obra-abierta');
  });

  it('exige decidir a mano los borradores y las propuestas', () => {
    expect(clasificarAccesos(DATOS.obras, new Map()).problemas).toEqual([
      '«norma-c»: el catálogo la llama «borrador_estandar_publico», que puede ser un borrador de norma o una propuesta; la tabla de accesos tiene que decir cuál.',
    ]);
  });

  it('también los papeles de trabajo del comité', () => {
    const obras = DATOS.obras.map((obra) =>
      obra.id === 'norma-c' ? { ...obra, access_type: 'official_standards_working_paper' } : obra,
    );
    expect(clasificarAccesos(obras, new Map()).problemas).toHaveLength(1);
  });

  it('la decisión sobre una copia se toma en su original', () => {
    const obras = DATOS.obras.map((obra) =>
      obra.id === 'libro-abierto-copia' ? { ...obra, access_type: 'borrador_estandar_publico' } : obra,
    );
    expect(clasificarAccesos(obras, tabla).problemas).toEqual([
      '«libro-abierto-copia»: el catálogo la llama «borrador_estandar_publico», que puede ser un borrador de norma o una propuesta; la tabla de accesos tiene que decir cuál de su original, «libro-abierto».',
    ]);
    const decidida = new Map([
      ...tabla,
      ['libro-abierto', { acceso: 'propuesta', motivo: 'Papel N1.' }],
    ] as const);
    const { accesos, problemas } = clasificarAccesos(obras, decidida);
    expect(problemas).toEqual([]);
    expect(accesos.get('libro-abierto-copia')).toBe('propuesta');
  });

  it('rechaza las filas que no sirven', () => {
    const filas = new Map<string, DecisionDeAcceso>([
      ...tabla,
      ['no-existe', borrador],
      ['libro-abierto-copia', borrador],
      ['parcial-y', borrador],
      ['comercial-x', borrador],
      ['origen-a', borrador],
    ]);
    expect(clasificarAccesos(DATOS.obras, filas).problemas).toEqual([
      'La tabla de accesos nombra «no-existe», que no está en el catálogo.',
      'La tabla de accesos nombra «libro-abierto-copia», que es una copia: se decide en su original, «libro-abierto».',
      'La tabla de accesos no puede cambiar «parcial-y»: el catálogo ya la hace gratuita en parte.',
      'La tabla de accesos no puede cambiar «comercial-x»: el catálogo ya la hace referencia comercial.',
      'La tabla de accesos no puede cambiar «origen-a»: el catálogo ya la hace documento de origen.',
    ]);
  });
});
