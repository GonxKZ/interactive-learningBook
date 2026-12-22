import { describe, expect, test } from 'vitest';
import { dictaminar, encender, escriturasDe, estaBien, pendientesQuePuedenLlegar } from './disco.ts';
import type { Configuracion, Dictamen, Disco, IdEscritura, Metodo } from './disco.ts';

const con = (metodo: Metodo, cambios: Partial<Configuracion> = {}): Configuracion => ({
  metodo,
  esperaAntesDeConfirmar: true,
  esperaAntesDeSuSitio: true,
  conSuma: false,
  ...cambios,
});
const enTandas = (configuracion: Configuracion): readonly string[] =>
  escriturasDe(configuracion).map(({ id, tanda }) => `${tanda} ${id}`);

describe('lo que se manda escribir', () => {
  test('sin diario, las tres a la vez', () => {
    expect(enTandas(con('sin-diario'))).toEqual(['0 mapa', '0 inodo', '0 datos']);
  });

  test('con todo en el diario, cada bloque se escribe dos veces', () => {
    expect(enTandas(con('diario-completo'))).toEqual([
      '0 lista',
      '0 copia-mapa',
      '0 copia-inodo',
      '0 copia-datos',
      '1 confirmacion',
      '2 mapa',
      '2 inodo',
      '2 datos',
    ]);
  });

  test('con metadatos y en orden, los datos van a su sitio antes de confirmar', () => {
    expect(enTandas(con('metadatos-ordenado'))).toEqual([
      '0 datos',
      '0 lista',
      '0 copia-mapa',
      '0 copia-inodo',
      '1 confirmacion',
      '2 mapa',
      '2 inodo',
    ]);
  });

  test('con metadatos y sin orden, a los datos no los espera nadie', () => {
    expect(enTandas(con('metadatos-sin-orden')).at(-1)).toBe('null datos');
  });

  test.each([
    [{ esperaAntesDeConfirmar: false }, ['0 confirmacion', '1 mapa']],
    [{ esperaAntesDeSuSitio: false }, ['1 confirmacion', '1 mapa']],
    [{ esperaAntesDeConfirmar: false, esperaAntesDeSuSitio: false }, ['0 confirmacion', '0 mapa']],
  ])('sin esperar en %o se juntan las tandas', (cambios, esperadas) => {
    expect(enTandas(con('metadatos-ordenado', cambios)).slice(4, 6)).toEqual(esperadas);
  });
});

describe('lo que puede llegar ahora', () => {
  const puede = (configuracion: Configuracion, ...llegadas: IdEscritura[]): readonly string[] =>
    pendientesQuePuedenLlegar(escriturasDe(configuracion), llegadas);

  test('cualquiera de la primera tanda que falte', () => {
    expect(puede(con('diario-completo'), 'copia-mapa')).toEqual(['lista', 'copia-inodo', 'copia-datos']);
  });

  test('la tanda siguiente, solo cuando ha terminado la anterior', () => {
    expect(puede(con('metadatos-ordenado'), 'lista', 'copia-mapa', 'copia-inodo')).toEqual(['datos']);
    expect(puede(con('metadatos-ordenado'), 'datos', 'lista', 'copia-mapa', 'copia-inodo')).toEqual([
      'confirmacion',
    ]);
  });

  test('lo que nadie espera, en cualquier momento', () => {
    expect(puede(con('metadatos-sin-orden'))).toEqual(['lista', 'copia-mapa', 'copia-inodo', 'datos']);
    expect(
      puede(
        con('metadatos-sin-orden'),
        'lista',
        'copia-mapa',
        'copia-inodo',
        'confirmacion',
        'mapa',
        'inodo',
      ),
    ).toEqual(['datos']);
  });

  test('nada, cuando ya está todo', () => {
    expect(puede(con('sin-diario'), 'mapa', 'inodo', 'datos')).toEqual([]);
  });
});

describe('al volver la corriente', () => {
  const VIEJO: Disco = { mapa: 'viejo', inodo: 'viejo', datos: 'viejo' };
  const TODAS: readonly IdEscritura[] = ['lista', 'copia-mapa', 'copia-inodo', 'copia-datos', 'confirmacion'];

  test('sin diario queda lo que hubiera llegado', () => {
    expect(encender(con('sin-diario'), ['inodo'])).toEqual({
      repaso: 'no-hay',
      disco: { ...VIEJO, inodo: 'nuevo' },
    });
  });

  test('sin la lista no se sabe a qué sitio iba cada copia', () => {
    expect(encender(con('diario-completo'), TODAS.slice(1))).toEqual({ repaso: 'vacio', disco: VIEJO });
  });

  test('sin la confirmación no se repite nada', () => {
    expect(encender(con('diario-completo'), TODAS.slice(0, 4))).toEqual({
      repaso: 'sin-confirmar',
      disco: VIEJO,
    });
  });

  test('confirmado, se repite todo aunque ya estuviera en su sitio', () => {
    const disco = { mapa: 'nuevo', inodo: 'nuevo', datos: 'nuevo' };
    expect(encender(con('diario-completo'), TODAS)).toEqual({ repaso: 'repetido', disco });
    expect(encender(con('diario-completo'), [...TODAS, 'inodo'])).toEqual({ repaso: 'repetido', disco });
  });

  test('si falta una copia, la suma lo nota', () => {
    const sinMapa = TODAS.filter((id) => id !== 'copia-mapa');
    expect(encender(con('diario-completo'), sinMapa)).toEqual({
      repaso: 'repetido',
      disco: { mapa: 'ceros', inodo: 'nuevo', datos: 'nuevo' },
    });
    expect(encender(con('diario-completo', { conSuma: true }), sinMapa)).toEqual({
      repaso: 'no-cuadra',
      disco: VIEJO,
    });
    expect(encender(con('diario-completo', { conSuma: true }), TODAS).repaso).toBe('repetido');
  });

  test('un diario de metadatos no sabe nada de los datos', () => {
    const apuntado = TODAS.filter((id) => id !== 'copia-datos');
    expect(encender(con('metadatos-sin-orden', { conSuma: true }), apuntado)).toEqual({
      repaso: 'repetido',
      disco: { mapa: 'nuevo', inodo: 'nuevo', datos: 'viejo' },
    });
  });
});

describe('el dictamen', () => {
  const casos: readonly (readonly [string, Disco, Dictamen])[] = [
    [
      'nada ha cambiado',
      { mapa: 'viejo', inodo: 'viejo', datos: 'viejo' },
      { nota: 'antigua', queja: 'ninguna' },
    ],
    [
      'los datos solos no los ve nadie',
      { mapa: 'viejo', inodo: 'viejo', datos: 'nuevo' },
      { nota: 'antigua', queja: 'ninguna' },
    ],
    [
      'un bloque ocupado que no es de nadie',
      { mapa: 'nuevo', inodo: 'viejo', datos: 'nuevo' },
      { nota: 'antigua', queja: 'bloque-perdido' },
    ],
    [
      'un bloque en uso que figura como libre',
      { mapa: 'viejo', inodo: 'nuevo', datos: 'nuevo' },
      { nota: 'nueva', queja: 'bloque-sin-marcar' },
    ],
    [
      'todo cuadra y el contenido es de otro',
      { mapa: 'nuevo', inodo: 'nuevo', datos: 'viejo' },
      { nota: 'con-la-carta', queja: 'ninguna' },
    ],
    [
      'todo cuadra y el contenido son ceros',
      { mapa: 'nuevo', inodo: 'nuevo', datos: 'ceros' },
      { nota: 'con-ceros', queja: 'ninguna' },
    ],
    [
      'sin inodo no hay archivo',
      { mapa: 'ceros', inodo: 'ceros', datos: 'nuevo' },
      { nota: 'ilegible', queja: 'inodo-borrado' },
    ],
    [
      'sin mapa, todo el disco figura como libre',
      { mapa: 'ceros', inodo: 'nuevo', datos: 'nuevo' },
      { nota: 'nueva', queja: 'mapa-borrado' },
    ],
  ];
  test.each(casos)('%s', (_, disco, esperado) => {
    expect(dictaminar(disco)).toEqual(esperado);
  });

  test('solo está bien la antigua o la nueva, y sin quejas', () => {
    expect(casos.map(([, disco]) => estaBien(dictaminar(disco)))).toEqual([
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(estaBien({ nota: 'nueva', queja: 'ninguna' })).toBe(true);
  });
});
