import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import type { Esquema } from './reparto.ts';

/** 10 KiB de código, 6 de montón y 3 de pila: con páginas de 4 KiB, 3, 2 y 1. */
const EDITOR = { id: 'editor', codigo: 10, monton: 6, pila: 3 };
const RELOJ = { id: 'reloj', codigo: 5, monton: 4, pila: 2 };

const seguir: Accion = { tipo: 'seguir' };
const cargar = (programa: string): Accion => ({ tipo: 'cargar', programa });
const leer = (programa: string, direccion: number): Accion => ({
  tipo: 'acceder',
  programa,
  direccion,
  operacion: 'leer',
});

function tras(cambios: Partial<Configuracion>, ...acciones: readonly Accion[]): Estado {
  const configuracion: Configuracion = {
    esquema: 'entero',
    conLimite: true,
    programas: [EDITOR, RELOJ],
    guion: [],
    ...cambios,
  };
  return acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar(configuracion),
  );
}

/** Los pasos que hacen falta para meter un programa entero. */
const entero = (esquema: Esquema, programa: string): readonly Accion[] => [
  cargar(programa),
  ...Array.from({ length: esquema === 'entero' ? 1 : 3 }, () => seguir),
];

const conEditor = (esquema: Esquema): Estado => tras({ esquema }, ...entero(esquema, 'editor'));

/** Lo que enseña una pieza, sin las explicaciones. */
function ver(estado: Estado, id: string): object | null {
  const pieza = motor.examinar(estado, id);
  if (pieza === null) return null;
  const { nombre, valor, padre, partes, relaciones, cifras = [] } = pieza;
  return {
    nombre,
    valor,
    padre,
    partes,
    relaciones: relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`),
    cifras: cifras.map((cifra) => `${cifra.nombre}: ${cifra.valor}`),
  };
}

const explica = (estado: Estado, id: string): string => motor.examinar(estado, id)?.explicacion ?? '';

describe('un programa', () => {
  it('dice cuánto usa, qué partes tiene y qué tabla necesita', () => {
    expect(ver(conEditor('entero'), 'editor')).toEqual({
      nombre: 'El editor',
      valor: 'En la memoria',
      padre: null,
      partes: ['editor/ve-codigo', 'editor/ve-monton', 'editor/ve-pila'],
      relaciones: ['necesita tabla-editor'],
      cifras: ['Lo que usa: 19 KiB'],
    });
  });

  it('sin cargar no necesita ninguna tabla', () => {
    expect(ver(tras({}), 'editor')).toMatchObject({ valor: 'Sin cargar', relaciones: [] });
  });

  it('solo se está cargando el que se está cargando', () => {
    const estado = tras({ esquema: 'segmentos' }, ...entero('segmentos', 'reloj'), cargar('editor'), seguir);
    expect(ver(estado, 'editor')).toMatchObject({ valor: 'Cargándose' });
    expect(ver(estado, 'reloj')).toMatchObject({ valor: 'En la memoria' });
  });

  it('dice que no cabe si se ha quedado fuera', () => {
    const programas = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ ...EDITOR, id }));
    const estado = tras({ programas }, ...programas.flatMap(({ id }) => entero('entero', id)));
    expect(programas.map(({ id }) => ver(estado, id))).toMatchObject([
      { valor: 'En la memoria' },
      { valor: 'En la memoria' },
      { valor: 'En la memoria' },
      { valor: 'En la memoria' },
      { valor: 'No cabe' },
    ]);
  });

  it('deja de decirlo en cuanto hay sitio para él', () => {
    const programas = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ ...EDITOR, id }));
    const llenos = programas.flatMap(({ id }) => entero('entero', id));
    const estado = tras({ programas }, ...llenos, { tipo: 'descargar', programa: 'b' });
    expect(ver(estado, 'e')).toMatchObject({ valor: 'Sin cargar' });
  });

  it('ve cada trozo en las direcciones de su espacio', () => {
    const estado = tras({});
    expect(ver(estado, 'editor/ve-codigo')).toEqual({
      nombre: 'El código que ve el editor',
      valor: 'de 0 a 10\u202F239',
      padre: 'editor',
      partes: [],
      relaciones: [],
      cifras: ['Tamaño: 10 KiB'],
    });
    expect(ver(estado, 'editor/ve-monton')).toMatchObject({ valor: 'de 16\u202F384 a 22\u202F527' });
    expect(ver(estado, 'editor/ve-pila')).toMatchObject({ valor: 'de 46\u202F080 a 49\u202F151' });
  });
});

describe('lo que el sistema operativo apunta de cada programa', () => {
  it('con una base y un límite son dos números', () => {
    const estado = conEditor('entero');
    expect(ver(estado, 'tabla-editor')).toEqual({
      nombre: 'La base y el límite del editor',
      valor: '1 pareja de números',
      padre: null,
      partes: ['tabla-editor/base', 'tabla-editor/limite'],
      relaciones: ['describe editor'],
      cifras: [],
    });
    expect(ver(estado, 'tabla-editor/base')).toEqual({
      nombre: 'Base del editor',
      valor: '65\u202F536',
      padre: 'tabla-editor',
      partes: [],
      relaciones: ['apunta editor/espacio'],
      cifras: [],
    });
    expect(ver(estado, 'tabla-editor/limite')).toEqual({
      nombre: 'Límite del editor',
      valor: '49\u202F152',
      padre: 'tabla-editor',
      partes: [],
      relaciones: ['protege ram'],
      cifras: [],
    });
  });

  it('sin comprobar el límite, lo dice', () => {
    const estado = tras({ conLimite: false }, ...entero('entero', 'editor'));
    expect(ver(estado, 'tabla-editor/limite')).toMatchObject({ valor: 'Sin comprobar' });
    expect(explica(estado, 'tabla-editor/limite')).toContain('nadie lo mira');
    expect(explica(conEditor('entero'), 'tabla-editor/limite')).toContain('antes de sumar');
  });

  it('con segmentos hay una pareja por trozo', () => {
    const estado = conEditor('segmentos');
    const segmento = (nombre: string, valor: string, tramo: string): object => ({
      nombre,
      valor,
      padre: 'tabla-editor',
      partes: [],
      relaciones: [`apunta editor/${tramo}`],
      cifras: [],
    });
    expect(ver(estado, 'tabla-editor')).toMatchObject({
      nombre: 'Los segmentos del editor',
      valor: '3 parejas de números',
      partes: ['tabla-editor/codigo', 'tabla-editor/monton', 'tabla-editor/pila'],
    });
    expect(['codigo', 'monton', 'pila'].map((tramo) => ver(estado, `tabla-editor/${tramo}`))).toEqual([
      segmento('Segmento del código del editor', 'base 65\u202F536, límite 10\u202F240', 'codigo'),
      segmento('Segmento del montón del editor', 'base 75\u202F776, límite 6144', 'monton'),
      segmento('Segmento de la pila del editor', 'base 81\u202F920, límite 3072', 'pila'),
    ]);
    expect(explica(estado, 'tabla-editor/pila')).toContain('crece hacia abajo');
    expect(explica(estado, 'tabla-editor/monton')).not.toContain('crece hacia abajo');
  });

  it('un segmento sin colocar todavía no lleva a ninguna parte', () => {
    const estado = tras({ esquema: 'segmentos' }, cargar('editor'), seguir);
    expect(ver(estado, 'tabla-editor/pila')).toMatchObject({ valor: 'Aún sin sitio', relaciones: [] });
  });

  it('con páginas hay una línea por cada página del espacio', () => {
    const estado = conEditor('paginas');
    expect(ver(estado, 'tabla-editor')).toMatchObject({
      nombre: 'La tabla de páginas del editor',
      valor: '6 líneas ocupadas de 12',
      partes: Array.from({ length: 12 }, (_, i) => `tabla-editor/linea-${i}`),
    });
    expect(ver(estado, 'tabla-editor/linea-1')).toEqual({
      nombre: 'Línea 1 de la tabla del editor',
      valor: 'marco 17, leer y ejecutar',
      padre: 'tabla-editor',
      partes: [],
      relaciones: ['apunta editor/pagina-1'],
      cifras: [],
    });
    expect(ver(estado, 'tabla-editor/linea-11')).toMatchObject({
      valor: 'marco 21, leer y escribir',
      relaciones: ['apunta editor/pagina-11'],
    });
    expect(explica(estado, 'tabla-editor/linea-1')).toBe(
      'Las direcciones de 4096 a 8191 están en ese marco, en el mismo orden.',
    );
  });

  it('una línea vacía dice qué direcciones no se usan', () => {
    const estado = conEditor('paginas');
    expect(ver(estado, 'tabla-editor/linea-3')).toMatchObject({ valor: 'Vacía', relaciones: [] });
    expect(explica(estado, 'tabla-editor/linea-3')).toBe(
      'El programa no usa las direcciones de 12\u202F288 a 16\u202F383. Si toca una, el procesador lanza una excepción.',
    );
  });

  it('no contesta por partes que esa tabla no tiene', () => {
    expect(ver(conEditor('entero'), 'tabla-editor/codigo')).toBeNull();
    expect(ver(conEditor('segmentos'), 'tabla-editor/linea-1')).toBeNull();
    expect(ver(conEditor('paginas'), 'tabla-editor/linea-12')).toBeNull();
    expect(ver(conEditor('paginas'), 'tabla-reloj')).toBeNull();
    expect(ver(conEditor('paginas'), 'tabla-reloj/linea-0')).toBeNull();
  });
});

describe('la RAM', () => {
  it('lleva la cuenta de lo libre y enseña lo que tiene de abajo arriba', () => {
    const estado = tras({}, ...entero('entero', 'editor'), ...entero('entero', 'reloj'), {
      tipo: 'descargar',
      programa: 'editor',
    });
    expect(ver(estado, 'ram')).toEqual({
      nombre: 'La RAM',
      valor: '144 KiB libres',
      padre: null,
      partes: ['sistema', 'hueco-64', 'reloj/espacio', 'hueco-160'],
      relaciones: [],
      cifras: [
        'Memoria entera: 256 KiB',
        'Huecos: 2',
        'Hueco más grande: 96 KiB',
        'Reservado y sin usar: 37 KiB',
        'Copiado para mover cosas: 0 KiB',
      ],
    });
  });

  it('un sitio entero lleva dentro el hueco de en medio', () => {
    const estado = conEditor('entero');
    expect(ver(estado, 'editor/espacio')).toEqual({
      nombre: 'Sitio del editor',
      valor: 'de 64 a 112 KiB',
      padre: 'ram',
      partes: [],
      relaciones: ['alimenta editor'],
      cifras: ['Sin usar: 29 KiB'],
    });
    expect(explica(estado, 'editor/espacio')).toContain('el hueco que hay entre ellos');
  });

  it('un segmento tiene lo que usa', () => {
    const estado = conEditor('segmentos');
    expect(ver(estado, 'editor/monton')).toMatchObject({
      nombre: 'El montón del editor',
      valor: 'de 74 a 80 KiB',
      relaciones: ['alimenta editor'],
      cifras: ['Sin usar: 0 KiB'],
    });
    expect(explica(estado, 'editor/monton')).toContain('de una pieza');
  });

  it('una página dice si llena su marco', () => {
    const estado = conEditor('paginas');
    expect(ver(estado, 'editor/pagina-1')).toMatchObject({
      nombre: 'Página 1 del editor',
      valor: 'marco 17',
      padre: 'ram',
      relaciones: ['alimenta editor'],
      cifras: ['Sin usar: 0 KiB'],
    });
    expect(ver(estado, 'editor/pagina-2')).toMatchObject({ cifras: ['Sin usar: 2 KiB'] });
    expect(explica(estado, 'editor/pagina-1')).toBe('Es una parte del código y llena su marco.');
    expect(explica(estado, 'editor/pagina-2')).toContain('no llena su marco');
  });

  it('un hueco sirve para cosas distintas según el reparto', () => {
    const segmentos = conEditor('segmentos');
    expect(ver(segmentos, 'hueco-83')).toMatchObject({
      nombre: 'Hueco en 83 KiB',
      valor: '173 KiB',
      padre: 'ram',
    });
    expect(explica(segmentos, 'hueco-83')).toContain('quepa entero');
    expect(explica(conEditor('paginas'), 'hueco-88')).toContain('marcos libres');
    expect(ver(segmentos, 'hueco-70')).toBeNull();
  });

  it('el sistema operativo manda en las tablas de los programas cargados, y en ninguna otra', () => {
    expect(ver(conEditor('entero'), 'sistema')).toMatchObject({
      nombre: 'El sistema operativo',
      valor: 'de 0 a 64 KiB',
      padre: 'ram',
      relaciones: ['controla tabla-editor'],
    });
  });
});

describe('el procesador', () => {
  it('sin un acceso, la MMU no trabaja con ninguna tabla', () => {
    expect(ver(conEditor('entero'), 'mmu')).toEqual({
      nombre: 'La MMU',
      valor: 'Sin trabajo',
      padre: null,
      partes: [],
      relaciones: ['traduce ram'],
      cifras: [],
    });
    expect(ver(conEditor('entero'), 'acceso')).toBeNull();
  });

  it('con un acceso, necesita la tabla de quien lo pide', () => {
    const estado = tras({}, ...entero('entero', 'editor'), leer('editor', 100));
    expect(ver(estado, 'mmu')).toMatchObject({
      valor: 'Con una dirección del editor',
      relaciones: ['necesita tabla-editor', 'traduce ram'],
    });
  });

  it('explica el trabajo que hace en cada reparto', () => {
    expect(explica(conEditor('entero'), 'mmu')).toContain('Compara con el límite y suma la base');
    expect(explica(tras({ conLimite: false }), 'mmu')).toContain('Suma la base y no pregunta');
    expect(explica(conEditor('segmentos'), 'mmu')).toContain('Elige un segmento');
    expect(explica(conEditor('paginas'), 'mmu')).toContain('Busca la página');
  });

  it('el acceso va contando por dónde va, hasta que apunta a donde ha llegado', () => {
    const pide = [...entero('entero', 'editor'), ...entero('entero', 'reloj'), leer('reloj', 100)];
    expect(ver(tras({}, ...pide), 'acceso')).toEqual({
      nombre: 'El acceso',
      valor: 'Por comprobar',
      padre: null,
      partes: [],
      relaciones: ['necesita mmu'],
      cifras: ['Dirección virtual: 100'],
    });
    expect(ver(tras({}, ...pide, seguir), 'acceso')).toMatchObject({ valor: 'Falta la suma' });
    expect(ver(tras({}, ...pide, seguir, seguir), 'acceso')).toMatchObject({
      valor: 'Dirección física 114\u202F788',
      relaciones: ['necesita mmu', 'apunta reloj/espacio'],
      cifras: ['Dirección virtual: 100', 'Dirección física: 114\u202F788'],
    });
  });

  it('el primer byte y el último de un trozo son suyos', () => {
    const acceso = (direccion: number): object | null =>
      ver(
        tras(
          {},
          ...entero('entero', 'editor'),
          ...entero('entero', 'reloj'),
          leer('editor', direccion),
          seguir,
          seguir,
        ),
        'acceso',
      );
    expect(acceso(0)).toMatchObject({ relaciones: ['necesita mmu', 'apunta editor/espacio'] });
    expect(acceso(49_151)).toMatchObject({ relaciones: ['necesita mmu', 'apunta editor/espacio'] });
  });

  it('sin límite puede acabar en la memoria de otro, y lo dice', () => {
    const estado = tras(
      { conLimite: false },
      ...entero('entero', 'editor'),
      ...entero('entero', 'reloj'),
      leer('editor', 49_252),
      seguir,
    );
    const pieza = motor.examinar(estado, 'acceso');
    expect(pieza?.relaciones[1]).toMatchObject({
      hacia: 'reloj/espacio',
      explicacion: 'La suma ha caído en memoria de otro programa.',
    });
  });

  it('con segmentos empieza por elegir, y si se sale acaba en una excepción', () => {
    const pide = [...entero('segmentos', 'editor'), leer('editor', 12_000)];
    expect(ver(tras({ esquema: 'segmentos' }, ...pide), 'acceso')).toMatchObject({ valor: 'Por traducir' });
    expect(ver(tras({ esquema: 'segmentos' }, ...pide, seguir, seguir), 'acceso')).toMatchObject({
      valor: 'Excepción',
      relaciones: ['necesita mmu'],
      cifras: ['Dirección virtual: 12\u202F000'],
    });
  });
});

describe('las palabras de cada reparto', () => {
  it('con páginas no falta una suma, falta poner el marco', () => {
    const pide = [...entero('paginas', 'editor'), leer('editor', 5000), seguir, seguir];
    expect(ver(tras({ esquema: 'paginas' }, ...pide), 'acceso')).toMatchObject({
      valor: 'Falta poner el marco',
    });
  });

  it('fuera de la RAM no hay excepción, porque no contesta nadie', () => {
    const programas = ['a', 'b', 'c', 'd'].map((id) => ({ ...EDITOR, id }));
    const llenos = programas.flatMap(({ id }) => entero('entero', id));
    const estado = tras({ programas, conLimite: false }, ...llenos, leer('d', 60_000), seguir);
    expect(ver(estado, 'acceso')).toMatchObject({ valor: 'Sin respuesta', relaciones: ['necesita mmu'] });
  });

  it('un solo KiB está libre, no libres', () => {
    const justos = [16, 16, 16, 15].map((pila, i) => ({ id: `p${i}`, codigo: 16, monton: 16, pila }));
    const estado = tras(
      { esquema: 'segmentos', programas: justos },
      ...justos.flatMap(({ id }) => entero('segmentos', id)),
    );
    expect(ver(estado, 'ram')).toMatchObject({ valor: '1 KiB libre' });
  });
});

describe('lo que hay en la mesa', () => {
  it('son los programas, las tablas de los cargados, la MMU, la RAM y el acceso si lo hay', () => {
    expect(motor.piezas(tras({}))).toEqual(['editor', 'reloj', 'mmu', 'ram']);
    expect(motor.piezas(tras({}, ...entero('entero', 'editor'), leer('editor', 0)))).toEqual([
      'editor',
      'tabla-editor',
      'reloj',
      'acceso',
      'mmu',
      'ram',
    ]);
  });
});
