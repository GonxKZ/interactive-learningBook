import { describe, expect, it } from 'vitest';
import {
  aplanar,
  bajada,
  cambio,
  esHoja,
  eventosDe,
  linaje,
  nombreDe,
  transicionDe,
  type Maquina,
} from './maquina.ts';

const estado = (id: string, madre: string | null = null, inicial: string | null = null) => ({
  id,
  nombre: id.toUpperCase(),
  madre,
  inicial,
});

const CASA: Maquina = {
  inicial: 'casa',
  estados: [
    estado('casa', null, 'abajo'),
    estado('abajo', 'casa', 'cocina'),
    estado('cocina', 'abajo'),
    estado('salon', 'abajo'),
    estado('arriba', 'casa'),
    estado('calle'),
  ],
  transiciones: [
    { desde: 'cocina', evento: 'cruzar', hacia: 'salon' },
    { desde: 'abajo', evento: 'subir', hacia: 'arriba' },
    { desde: 'casa', evento: 'salir', hacia: 'calle' },
    { desde: 'calle', evento: 'entrar', hacia: 'casa' },
  ],
};

describe('el parentesco', () => {
  it('va de dentro afuera', () => {
    expect(linaje(CASA, 'cocina')).toEqual(['cocina', 'abajo', 'casa']);
    expect(linaje(CASA, 'calle')).toEqual(['calle']);
    expect(linaje(CASA, 'jardín')).toEqual([]);
  });

  it('un círculo escrito por el lector no lo cuelga', () => {
    const circular: Maquina = { ...CASA, estados: [estado('a', 'b', 'b'), estado('b', 'a', 'a')] };
    expect(linaje(circular, 'a')).toEqual(['a', 'b']);
    expect(bajada(circular, 'a')).toEqual(['a', 'b']);
  });

  it('es hoja el que no contiene a ninguno', () => {
    expect(CASA.estados.filter(({ id }) => esHoja(CASA, id)).map(({ id }) => id)).toEqual([
      'cocina',
      'salon',
      'arriba',
      'calle',
    ]);
  });

  it('se baja por el inicial de cada uno', () => {
    expect(bajada(CASA, 'casa')).toEqual(['casa', 'abajo', 'cocina']);
    expect(bajada(CASA, 'salon')).toEqual(['salon']);
    expect(bajada(CASA, 'jardín')).toEqual([]);
  });

  it('lo que no existe se llama por su identificador', () => {
    expect([nombreDe(CASA, 'salon'), nombreDe(CASA, 'jardín')]).toEqual(['SALON', 'jardín']);
  });
});

describe('de qué se sale y en qué se entra', () => {
  it.each([
    ['cocina', 'salon', ['cocina'], ['salon']],
    ['cocina', 'arriba', ['cocina', 'abajo'], ['arriba']],
    ['salon', 'calle', ['salon', 'abajo', 'casa'], ['calle']],
    ['calle', 'casa', ['calle'], ['casa', 'abajo', 'cocina']],
    ['calle', 'salon', ['calle'], ['casa', 'abajo', 'salon']],
    ['salon', 'casa', ['salon', 'abajo'], ['abajo', 'cocina']],
    ['cocina', 'cocina', [], []],
  ])('de %s a %s', (desde, hacia, salen, entran) => {
    expect(cambio(CASA, desde, hacia)).toEqual({ salen, entran });
  });
});

describe('las transiciones', () => {
  it('se buscan por estado y evento', () => {
    expect(transicionDe(CASA, 'abajo', 'subir')?.hacia).toBe('arriba');
    expect(transicionDe(CASA, 'cocina', 'subir')).toBeUndefined();
    expect(transicionDe(CASA, 'abajo', 'cruzar')).toBeUndefined();
  });

  it('dan la lista de eventos, sin repetir', () => {
    const otra = { desde: 'salon', evento: 'cruzar', hacia: 'cocina' };
    expect(eventosDe({ ...CASA, transiciones: [...CASA.transiciones, otra] })).toEqual([
      'cruzar',
      'subir',
      'salir',
      'entrar',
    ]);
  });
});

describe('aplanar', () => {
  const plana = aplanar(CASA);

  it('deja solo las hojas, sin nadie que las contenga', () => {
    expect(plana.estados).toEqual(['cocina', 'salon', 'arriba', 'calle'].map((id) => estado(id)));
    expect(plana.inicial).toBe('cocina');
  });

  it('cada hoja escribe lo que le resolvían los de fuera, y se va directamente a otra hoja', () => {
    expect(plana.transiciones).toEqual([
      { desde: 'cocina', evento: 'cruzar', hacia: 'salon' },
      { desde: 'cocina', evento: 'subir', hacia: 'arriba' },
      { desde: 'cocina', evento: 'salir', hacia: 'calle' },
      { desde: 'salon', evento: 'subir', hacia: 'arriba' },
      { desde: 'salon', evento: 'salir', hacia: 'calle' },
      { desde: 'arriba', evento: 'salir', hacia: 'calle' },
      { desde: 'calle', evento: 'entrar', hacia: 'cocina' },
    ]);
  });

  it('manda la de más adentro si la escriben los dos', () => {
    const propia = { desde: 'cocina', evento: 'salir', hacia: 'arriba' };
    const otra = aplanar({ ...CASA, transiciones: [...CASA.transiciones, propia] });
    expect(transicionDe(otra, 'cocina', 'salir')?.hacia).toBe('arriba');
    expect(transicionDe(otra, 'salon', 'salir')?.hacia).toBe('calle');
  });

  it('aplanar dos veces es aplanar una', () => {
    expect(aplanar(plana)).toEqual(plana);
  });
});
