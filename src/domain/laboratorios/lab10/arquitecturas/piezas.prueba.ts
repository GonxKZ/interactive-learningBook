import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { motor } from './motor.ts';
import { examinar, piezas } from './piezas.ts';

const configuracion: Configuracion = {
  cuantas: 8,
  semilla: 5,
  clases: 4,
  bytesFrios: 8,
  barajados: false,
  primero: 'objetos',
  conMezcla: true,
  ritmo: 'fotograma',
  pasos: 3,
  bytesDeL1: 1024,
};
const de = (cambios: Partial<Configuracion> = {}, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ ...configuracion, ...cambios }),
  );
const FOTOGRAMA: Accion = { tipo: 'fotograma' };

/** La memoria de un programa solo se ve por dentro mirándolo, así que se le mira. */
const mirandoA = (estado: Estado, id: string): Estado => {
  const [programa, dentro] = id.split('/');
  const suyo = estado.programas.find((uno) => uno.programa === programa);
  return suyo === undefined || dentro === undefined ? estado : { ...estado, mirado: suyo.programa };
};

const ver = (estado: Estado, id: string): PiezaViva => {
  const pieza = examinar(mirandoA(estado, id), id);
  if (pieza === null) throw new Error(`No hay ninguna pieza «${id}»`);
  return pieza;
};
const cifraDe = ({ cifras = [] }: PiezaViva, nombre: string): string | undefined =>
  cifras.find((una) => una.nombre === nombre)?.valor;
const relacionados = ({ relaciones }: PiezaViva, tipo: string): readonly string[] =>
  relaciones.filter((una) => una.tipo === tipo).map(({ hacia }) => hacia);

describe('lo que se puede señalar', () => {
  it('arriba están la pecera, cada programa y la escala', () => {
    expect(piezas(de())).toEqual([
      'pecera',
      'objetos',
      'tabla',
      'variante',
      'campos',
      'ecs',
      'mezcla',
      'escala',
    ]);
    expect(piezas(de({ conMezcla: false }))).not.toContain('mezcla');
  });

  it.each([
    'particula-8',
    'particula-01',
    'particula-x',
    'objetos/objeto-8',
    'objetos/linea-zz',
    'objetos/linea-1',
    'escala/nadie',
    'escala/',
    'nadie',
    'nadie/objeto-1',
    '',
  ])('«%s» no existe', (id) => {
    expect(examinar(de(), id)).toBeNull();
  });

  it('la mezcla no existe si no se ha pedido', () => {
    const sin = de({ conMezcla: false });
    expect(examinar(sin, 'mezcla')).toBeNull();
    expect(examinar(sin, 'escala/mezcla')).toBeNull();
  });
});

describe('la pecera', () => {
  it('dice por dónde va y de qué memoria sale el dibujo', () => {
    expect(ver(de(), 'pecera')).toMatchObject({ valor: 'Fotograma 0', padre: null });
    expect(ver(de({}, { tipo: 'visita' }), 'pecera').valor).toBe('Fotograma 0, visita 1');
    expect(ver(de({}, { tipo: 'mirar', programa: 'ecs' }), 'pecera').explicacion).toBe(
      'Una caja cuadrada de 1,41 de lado con 8 partículas. Se dibuja con los números que hay en la memoria que recorre el ECS.',
    );
    expect(ver(de(), 'pecera').partes).toHaveLength(8);
  });
});

describe('una partícula', () => {
  it('enseña sus siete números con sus bits', () => {
    const { cifras = [], nombre, valor } = ver(de({}, FOTOGRAMA), 'particula-3');
    expect(nombre).toBe('Brasa 3');
    expect(valor).toMatch(/^x \d,\d{3} · y \d,\d{3}$/u);
    expect(cifras.map((una) => una.nombre)).toEqual([
      ...['x', 'y', 'vx', 'vy'],
      ...['Empujón en x', 'Empujón en y', 'Brillo'],
    ]);
    for (const una of cifras) expect(una.valor).toMatch(/^−?\d+,\d{4} · 0x[0-9a-f]{8}$/u);
  });

  it('la nombran las líneas donde están sus datos, en cada programa', () => {
    const estado = de({}, FOTOGRAMA);
    const lineas = estado.programas
      .flatMap(({ programa }) => ver({ ...estado, mirado: programa }, programa).partes)
      .filter(
        (id) => id.includes('/linea-') && relacionados(ver(estado, id), 'describe').includes('particula-2'),
      );
    expect(new Set(lineas.map((id) => id.split('/')[0]))).toEqual(
      new Set(['objetos', 'tabla', 'variante', 'campos', 'ecs', 'mezcla']),
    );
    // En los arrays, sus siete números están en siete sitios. Con ocho partículas, varios caben en una línea.
    const enArrays = lineas.filter((id) => id.startsWith('campos/')).length;
    expect(enArrays).toBeGreaterThan(lineas.filter((id) => id.startsWith('tabla/')).length);
  });
});

describe('un programa', () => {
  it('cuenta lo que ha tocado y lo que ha pedido', () => {
    const objetos = ver(de({}, FOTOGRAMA), 'objetos');
    expect(objetos.valor).toMatch(/^Fotograma 1: \d+ líneas$/u);
    // El array de punteros y ocho objetos.
    expect(cifraDe(objetos, 'Peticiones de memoria')).toBe('9');
    expect(cifraDe(objetos, 'Punteros que sigue')).toBe('16');
    expect(cifraDe(objetos, 'Funciones que elige al ejecutarse')).toBe('8');
    expect(cifraDe(objetos, 'Fallos en L1')).not.toBe('0');
    const campos = ver(de({}, FOTOGRAMA), 'campos');
    expect(cifraDe(campos, 'Punteros que sigue')).toBe('0');
    expect(cifraDe(campos, 'Funciones que elige al ejecutarse')).toBe('0');
    // Cuatro clases y doce arrays de cada una.
    expect(cifraDe(campos, 'Peticiones de memoria')).toBe('48');
    // La tabla y el variant eligen la función sin seguir punteros a objetos.
    expect(cifraDe(ver(de({}, FOTOGRAMA), 'tabla'), 'Punteros que sigue')).toBe('0');
    expect(cifraDe(ver(de({}, FOTOGRAMA), 'variante'), 'Funciones que elige al ejecutarse')).toBe('8');
  });

  it('a medias, dice por qué visita va el que se mira, y solo él', () => {
    const estado = de({}, { tipo: 'visita' });
    expect(ver(estado, 'objetos').valor).toMatch(/^Visita 1 de 8: /u);
    expect(ver(estado, 'tabla').valor).toBe('Fotograma 0: 0 líneas');
    expect(cifraDe(ver(estado, 'tabla'), 'Bytes que usa de cada línea')).toBe('0,0');
  });

  it('dice lo que cuesta la brasa solo si está', () => {
    const NOMBRE = 'Código para añadir la brasa';
    expect(cifraDe(ver(de(), 'objetos'), NOMBRE)).toBe('5 líneas en 2 sitios');
    expect(cifraDe(ver(de(), 'ecs'), NOMBRE)).toBe('1 línea en 1 sitio');
    expect(cifraDe(ver(de({ clases: 3 }), 'ecs'), NOMBRE)).toBeUndefined();
  });

  it('contiene sus bloques y sus líneas, y todos existen', () => {
    const estado = de({}, FOTOGRAMA);
    for (const { programa } of estado.programas) {
      const { partes } = ver({ ...estado, mirado: programa }, programa);
      expect(partes.length).toBeGreaterThan(2);
      for (const parte of partes) expect(ver(estado, parte).padre).toBe(programa);
    }
  });

  it('si no se mira, no enseña lo de dentro', () => {
    const estado = de({}, FOTOGRAMA);
    expect(estado.mirado).toBe('objetos');
    expect(examinar(estado, 'objetos/objeto-1')).not.toBeNull();
    expect(ver(estado, 'tabla').partes).toEqual([]);
    expect(examinar(estado, 'tabla/particulas')).toBeNull();
  });
});

describe('un bloque de memoria', () => {
  it.each([
    ['objetos/punteros', 'Los punteros', 'Un puntero de 8 bytes por objeto'],
    ['objetos/objeto-2', 'Objeto 2', '72 bytes, y los 8 primeros'],
    ['objetos/tabla-virtual-humo', 'Tabla virtual del humo', 'La escribe el compilador'],
    ['tabla/particulas', 'Las partículas', 'Cada una ocupa 68 bytes'],
    ['tabla/funciones', 'La tabla de funciones', 'Una dirección de función por clase'],
    [
      'campos/chispa-fx',
      'Las `fx` de las chispas',
      'Un array con las `fx` de las chispas, y nada más: 8 bytes',
    ],
    ['campos/metralla-frio', 'Lo que solo lee el dibujo de la metralla', '16 bytes'],
    ['ecs/brasa-ligereza', 'La ligereza de las brasas', '8 bytes'],
    ['ecs/brasa-empuje', 'Los empujones de las brasas', '16 bytes'],
  ])('%s se llama «%s», con su lengüeta', (id, nombre, dice) => {
    const pieza = ver(de(), id);
    expect(pieza.nombre).toBe(`${nombre} (${id.startsWith('ecs/') ? 'ECS' : (id.split('/')[0] ?? '')})`);
    expect(pieza.explicacion).toContain(dice);
    expect(pieza.valor).toMatch(/^0x[0-9a-f]+ · /u);
  });

  it('los punteros llevan a los objetos, y cada objeto, a su tabla virtual y a su partícula', () => {
    const estado = de();
    expect(relacionados(ver(estado, 'objetos/punteros'), 'apunta')).toEqual(
      Array.from({ length: 8 }, (_, cual) => `objetos/objeto-${cual}`),
    );
    const objeto = ver(estado, 'objetos/objeto-5');
    expect(relacionados(objeto, 'apunta')).toEqual(['objetos/tabla-virtual-humo']);
    expect(relacionados(objeto, 'describe')).toEqual(['particula-5']);
    expect(ver(estado, 'ecs/humo-freno').relaciones).toEqual([]);
  });
});

describe('una línea de caché', () => {
  const primeraDe = (estado: Estado, programa: string, bloque: string): string => {
    const direccion = /0x([0-9a-f]+)/u.exec(ver(estado, `${programa}/${bloque}`).valor)?.[1] ?? '';
    return `${programa}/linea-${Math.floor(Number.parseInt(direccion, 16) / 64).toString(16)}`;
  };

  it('dice quién vive en ella y qué bytes se han usado', () => {
    const estado = de({}, FOTOGRAMA);
    const linea = ver(estado, primeraDe(estado, 'campos', 'chispa-x'));
    expect(linea.explicacion).toContain('2 partículas');
    expect(relacionados(linea, 'describe')).toEqual(['particula-0', 'particula-4']);
    expect(cifraDe(linea, 'Bytes leídos')).not.toBe('0');
    expect(linea.valor).toMatch(/^\d+ de 64 bytes usados, ha venido de la memoria$/u);
  });

  it('en el segundo fotograma, las que caben ya estaban en L1', () => {
    const estado = de({ conMezcla: false, clases: 1 }, FOTOGRAMA, FOTOGRAMA);
    expect(ver(estado, primeraDe(estado, 'campos', 'chispa-x')).valor).toContain('ya estaba en L1');
  });

  it('dos programas la tienen en la misma dirección, y el nombre las distingue', () => {
    const nombres = (['objetos', 'variante', 'ecs'] as const).map(
      (programa) => ver(de(), `${programa}/linea-400`).nombre,
    );
    expect(nombres).toEqual(['Línea 0x10000 (objetos)', 'Línea 0x10000 (variant)', 'Línea 0x10000 (ECS)']);
  });

  it('una que el paso no necesita sigue sin tocar', () => {
    const estado = de({ bytesFrios: 128 }, FOTOGRAMA);
    const fria = ver(estado, primeraDe(estado, 'campos', 'metralla-frio'));
    const siguiente = `campos/linea-${(Number.parseInt(fria.id.slice('campos/linea-'.length), 16) + 1).toString(16)}`;
    expect(ver(estado, siguiente)).toMatchObject({ valor: 'Sin tocar', cifras: [] });
    expect(ver(estado, siguiente).explicacion).toBe(
      'Guarda datos de una partícula: lo que solo lee el dibujo.',
    );
  });

  it('las del ejecutable son de una clase entera', () => {
    const estado = de({}, FOTOGRAMA);
    const linea = ver(estado, 'tabla/linea-204');
    expect(linea.explicacion).toContain('Es del ejecutable');
    expect(linea.relaciones).toEqual([]);
  });
});

describe('la escala', () => {
  it('dice cuánto recorre cada programa y dónde cabe', () => {
    const estado = de({}, { tipo: 'duplicar' }, { tipo: 'duplicar' });
    expect(ver(estado, 'escala')).toMatchObject({ valor: '256 partículas', padre: null });
    expect(ver(estado, 'escala').partes).toHaveLength(6);
    const objetos = ver(estado, 'escala/objetos');
    expect(objetos.valor).toMatch(/KiB: cabe en L1$/u);
    expect(objetos.explicacion).toContain('Pasa una sola vez por cada una');
    expect(relacionados(objetos, 'describe')).toEqual(['objetos']);
  });

  it('el ECS pasa más de una vez por algunas líneas', () => {
    const { explicacion, cifras = [] } = ver(de(), 'escala/ecs');
    expect(explicacion).toContain('Pasa más de una vez por algunas');
    const [lineas = 0, pedidas = 0] = cifras.map(({ valor }) => Number(valor.replace('.', '')));
    expect(pedidas).toBeGreaterThan(lineas);
  });

  it('con muchas, dice en qué nivel cabe y en cuál no', () => {
    const doblar = Array.from({ length: 15 }, (): Accion => ({ tipo: 'duplicar' }));
    expect(ver(de({}, ...doblar), 'escala/objetos').valor).toMatch(/MiB: no cabe en ninguna caché$/u);
    expect(ver(de({}, ...doblar.slice(0, 6)), 'escala/campos').valor).toMatch(/KiB: cabe en L2$/u);
  });
});

describe('el empujón que enseña una partícula', () => {
  /** Las clases se reparten por turno: chispa, humo, metralla y brasa. */
  const metralla = 'particula-2';
  const matizDe = (estado: Estado, id: string): string | undefined =>
    ver(estado, id).cifras?.find(({ nombre }) => nombre === 'Empujón en x')?.matiz;
  const YA = 'ya reducido: el sistema «amortiguar» lo guarda encima del que llegó';

  it('en el ECS, después de pasar «amortiguar», es otro número y se dice por qué', () => {
    const tras = de({ primero: 'ecs' }, FOTOGRAMA);
    const enLosObjetos: Estado = { ...tras, mirado: 'objetos' };
    expect(cifraDe(ver(tras, metralla), 'Empujón en x')).not.toBe(
      cifraDe(ver(enLosObjetos, metralla), 'Empujón en x'),
    );
    expect(matizDe(tras, metralla)).toBe(YA);
    expect(matizDe(enLosObjetos, metralla)).not.toBe(YA);
  });

  it('con las que no tienen ligereza no pasa nada, y antes de empezar tampoco', () => {
    const tras = de({ primero: 'ecs' }, FOTOGRAMA);
    expect(matizDe(tras, 'particula-0')).not.toBe(YA);
    expect(matizDe(de({ primero: 'ecs' }), metralla)).not.toBe(YA);
  });

  it('con el fotograma a medias depende de si el sistema ya ha llegado a ella', () => {
    const configurada = { primero: 'ecs', ritmo: 'visita' } as const;
    let estado = de(configurada);
    const vistos: (string | undefined)[] = [];
    while (estado.fotograma === 0) {
      vistos.push(matizDe(estado, metralla));
      estado = motor.reducir(estado, { tipo: 'visita' }).estado;
    }
    const primera = vistos.indexOf(YA);
    expect(primera).toBeGreaterThan(0);
    expect(vistos.slice(primera).every((uno) => uno === YA)).toBe(true);
  });
});
