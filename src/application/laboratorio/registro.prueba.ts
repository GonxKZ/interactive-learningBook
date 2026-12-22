import { describe, expect, it } from 'vitest';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Laboratorio, MesaRegistrada } from '#dominio/laboratorios/nucleo/motor.ts';
import { dosHilos, mesaDeCuenta, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { MesaDeCuenta } from './_pruebas/cuenta.ts';
import {
  buscarEscena,
  buscarEscenaDeInstrumento,
  esMesaRegistrada,
  fichasDelRegistro,
  registrarModulos,
} from './registro.ts';

const mesa = (id: MesaDeCuenta['ficha']['id'], ...escenas: readonly string[]): MesaRegistrada =>
  registrar({
    ...mesaDeCuenta,
    ficha: { ...mesaDeCuenta.ficha, id, titulo: `Mesa ${id}` },
    motor: { ...motorDeCuenta, id },
    escenarios: [
      { ...dosHilos, id: escenas[0] ?? 'primera' },
      ...escenas.slice(1).map((escena) => ({ ...dosHilos, id: escena })),
    ],
  });

const portada = (mesas: Laboratorio['mesas'], ...previstas: readonly string[]): Laboratorio => ({
  id: 'lab02',
  titulo: 'La CPU por dentro',
  resumen: 'Cinco mesas para ver qué hace un núcleo.',
  mesas,
  ...(previstas.length === 0 ? {} : { previstas }),
});

const RAIZ = '/src/domain';

const bien = {
  portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache', 'coherencia']) },
  mesas: {
    [`${RAIZ}/laboratorios/lab02/coherencia/mesa.ts`]: mesa('lab02/coherencia', 'dos-lectores', 'libre'),
    [`${RAIZ}/laboratorios/lab02/cache/mesa.ts`]: mesa('lab02/cache', 'cuatro-recorridos', 'libre'),
  },
  instrumentos: { [`${RAIZ}/instrumentos/ins-semaforo/instrumento.ts`]: mesa('ins-semaforo', 'dos-hilos') },
};

describe('el registro de laboratorios', () => {
  it('reúne cada laboratorio con sus mesas en el orden de su portada, y los instrumentos', () => {
    const registro = registrarModulos(bien);
    expect(registro.defectos).toEqual([]);
    const lab02 = registro.laboratorios.get('lab02');
    expect(lab02?.portada.titulo).toBe('La CPU por dentro');
    expect([...(lab02?.mesas.keys() ?? [])]).toEqual(['lab02/cache', 'lab02/coherencia']);
    expect([...registro.instrumentos.keys()]).toEqual(['ins-semaforo']);
  });

  it('da las fichas que necesita el contenido para nombrar y enlazar', () => {
    const { laboratorios, mesas } = fichasDelRegistro(registrarModulos(bien));
    expect([...laboratorios.keys()]).toEqual(['lab02']);
    expect([...mesas.entries()].map(([id, ficha]) => [id, ficha.titulo])).toEqual([
      ['lab02/cache', 'Mesa lab02/cache'],
      ['lab02/coherencia', 'Mesa lab02/coherencia'],
      ['ins-semaforo', 'Mesa ins-semaforo'],
    ]);
  });

  it.each([
    [
      'una mesa que no está en la portada',
      { ...bien, portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache']) } },
      'La mesa «lab02/coherencia» no está en la lista de mesas de «lab02/laboratorio.ts»',
    ],
    [
      'una portada que nombra una mesa sin carpeta',
      {
        ...bien,
        portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache', 'coherencia', 'tlb']) },
      },
      'La portada de «lab02» nombra la mesa «tlb», pero no existe «lab02/tlb/mesa.ts»',
    ],
    [
      'una portada que repite una mesa',
      {
        ...bien,
        portadas: {
          [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache', 'coherencia', 'cache']),
        },
      },
      'La portada de «lab02» nombra dos veces la mesa «cache»',
    ],
    [
      'una mesa que se llama como la carpeta de lo común',
      {
        ...bien,
        portadas: {
          [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache', 'coherencia', 'comun']),
        },
        mesas: { ...bien.mesas, [`${RAIZ}/laboratorios/lab02/comun/mesa.ts`]: mesa('lab02/comun') },
      },
      '«comun» es la carpeta de lo que comparten las mesas de un laboratorio, no una mesa',
    ],
    [
      'una mesa con un nombre que no es estable',
      {
        ...bien,
        portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache', 'coherencia', 'Tlb']) },
        mesas: { ...bien.mesas, [`${RAIZ}/laboratorios/lab02/Tlb/mesa.ts`]: mesa('lab02/cache') },
      },
      '«Tlb» no es un nombre estable para una mesa',
    ],
    [
      'unas mesas sin portada',
      { ...bien, portadas: {} },
      'Hay mesas en «lab02», pero falta su portada, «lab02/laboratorio.ts»',
    ],
    [
      'una portada que no es la de su carpeta',
      {
        ...bien,
        portadas: {
          [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { ...portada(['cache', 'coherencia']), id: 'lab03' },
        },
      },
      'La portada de la carpeta «lab02» dice ser de «lab03»',
    ],
    [
      'una carpeta que no es un laboratorio',
      {
        ...bien,
        portadas: { ...bien.portadas, [`${RAIZ}/laboratorios/lab13/laboratorio.ts`]: portada(['cache']) },
      },
      'La carpeta «lab13» no es un laboratorio: van de lab01 a lab12',
    ],
    [
      'una portada sin nombre',
      {
        ...bien,
        portadas: {
          [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: {
            titulo: 'La CPU',
            resumen: 'Sí.',
            mesas: ['cache'],
          },
        },
      },
      '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
    ],
    [
      'una portada con un título que no es un texto',
      {
        ...bien,
        portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { ...portada(['cache']), titulo: 2 } },
      },
      '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
    ],
    [
      'una portada con un resumen que no es un texto',
      {
        ...bien,
        portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { ...portada(['cache']), resumen: null } },
      },
      '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
    ],
    [
      'una portada con un nombre que no es un texto',
      {
        ...bien,
        portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { ...portada(['cache']), id: 2 } },
      },
      '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
    ],
    [
      'una portada con una lista de mesas que no es una lista',
      {
        ...bien,
        portadas: {
          [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { ...portada(['cache']), mesas: 'cache' },
        },
      },
      '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
    ],
    [
      'una portada con una mesa que no es un texto',
      {
        ...bien,
        portadas: {
          [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { ...portada(['cache']), mesas: ['cache', 2] },
        },
      },
      '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
    ],
    [
      'una portada que no es un objeto',
      { ...bien, portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: 'lab02' } },
      '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
    ],
    [
      'una portada mal exportada',
      { ...bien, portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { titulo: 'La CPU' } } },
      '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
    ],
    [
      'una portada sin mesas',
      {
        ...bien,
        portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { ...portada(['cache']), mesas: [] } },
      },
      'La portada de «lab02» no nombra ninguna mesa',
    ],
    [
      'una portada de un laboratorio que no existe',
      {
        ...bien,
        portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: { ...portada(['cache']), id: 'lab99' } },
      },
      'La portada de la carpeta «lab02» dice ser de «lab99»',
    ],
    [
      'una mesa en la carpeta de lo común',
      {
        ...bien,
        mesas: { ...bien.mesas, [`${RAIZ}/laboratorios/lab02/comun/mesa.ts`]: mesa('lab02/comun') },
      },
      '«comun» es la carpeta de lo que comparten las mesas de un laboratorio, no una mesa',
    ],
    [
      'una mesa en una carpeta que no es un laboratorio',
      {
        ...bien,
        mesas: { ...bien.mesas, [`${RAIZ}/laboratorios/lab00/cache/mesa.ts`]: mesa('lab02/cache') },
      },
      'La carpeta «lab00» no es un laboratorio: van de lab01 a lab12',
    ],
    [
      'una mesa mal exportada',
      { ...bien, mesas: { ...bien.mesas, [`${RAIZ}/laboratorios/lab02/cache/mesa.ts`]: mesaDeCuenta } },
      '«lab02/cache/mesa.ts» no exporta por defecto una mesa envuelta con registrar',
    ],
    [
      'una mesa que no es la de su carpeta',
      { ...bien, mesas: { ...bien.mesas, [`${RAIZ}/laboratorios/lab02/cache/mesa.ts`]: mesa('lab02/tlb') } },
      'La mesa de la carpeta «lab02/cache» dice ser «lab02/tlb»',
    ],
    [
      'un instrumento que no es el de su carpeta',
      { ...bien, instrumentos: { [`${RAIZ}/instrumentos/ins-semaforo/instrumento.ts`]: mesa('ins-reloj') } },
      'El instrumento de la carpeta «ins-semaforo» dice ser «ins-reloj»',
    ],
    [
      'una carpeta de instrumento sin el prefijo',
      { ...bien, instrumentos: { [`${RAIZ}/instrumentos/semaforo/instrumento.ts`]: mesa('ins-semaforo') } },
      'La carpeta «semaforo» no es un instrumento: los instrumentos se llaman «ins-…»',
    ],
    [
      'un instrumento mal exportado',
      { ...bien, instrumentos: { [`${RAIZ}/instrumentos/ins-semaforo/instrumento.ts`]: undefined } },
      '«ins-semaforo/instrumento.ts» no exporta por defecto una mesa envuelta con registrar',
    ],
  ] as const)('señala %s', (_, modulos, defecto) => {
    expect(registrarModulos(modulos).defectos).toContain(defecto);
  });

  describe('las mesas previstas', () => {
    const defectosCon = (suya: unknown): readonly string[] =>
      registrarModulos({ ...bien, portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: suya } })
        .defectos;

    it('no son un defecto mientras están por hacer', () => {
      expect(defectosCon(portada(['cache', 'coherencia'], 'orden', 'canal'))).toEqual([]);
    });

    it('la que ya está hecha tiene que pasar a la lista de mesas, y solo se dice una vez', () => {
      expect(defectosCon(portada(['cache'], 'coherencia'))).toEqual([
        'La mesa «lab02/coherencia» ya está hecha: pásala de «previstas» a «mesas» en «lab02/laboratorio.ts»',
      ]);
    });

    it('la que está en las dos listas sobra en la de previstas', () => {
      expect(defectosCon(portada(['cache', 'coherencia'], 'orden', 'cache'))).toEqual([
        'La mesa «lab02/cache» ya está hecha: quítala de «previstas» en «lab02/laboratorio.ts»',
      ]);
    });

    it('siguen las reglas de los nombres de las demás', () => {
      expect(defectosCon(portada(['cache', 'coherencia'], 'comun', 'Orden', 'canal', 'canal'))).toEqual([
        '«comun» es la carpeta de lo que comparten las mesas de un laboratorio, no una mesa',
        '«Orden» no es un nombre estable para una mesa',
        'La portada de «lab02» nombra dos veces la mesa «canal»',
      ]);
    });

    it.each([
      ['un texto', 'orden'],
      ['una lista con un número', ['orden', 2]],
    ])('%s en lugar de una lista de nombres no vale', (_, previstas) => {
      expect(defectosCon({ ...portada(['cache', 'coherencia']), previstas })).toContain(
        '«lab02/laboratorio.ts» no exporta por defecto la portada del laboratorio',
      );
    });
  });

  it('una portada con faltas en su título o su resumen no pasa', () => {
    const conFaltas = { ...portada(['cache', 'coherencia']), titulo: 'la CPU', resumen: 'Cinco mesas' };
    expect(
      registrarModulos({ ...bien, portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: conFaltas } })
        .defectos,
    ).toEqual(['El título de «lab02» empieza en minúscula', 'El resumen de «lab02» no acaba en punto']);
  });

  it('ordena los instrumentos alfabéticamente y evita repetir el mismo defecto', () => {
    const ordenado = registrarModulos({
      portadas: {},
      mesas: {},
      instrumentos: {
        [`${RAIZ}/instrumentos/ins-zeta/instrumento.ts`]: mesa('ins-zeta'),
        [`${RAIZ}/instrumentos/ins-alfa/instrumento.ts`]: mesa('ins-alfa'),
      },
    });
    expect([...ordenado.instrumentos.keys()]).toEqual(['ins-alfa', 'ins-zeta']);

    const comunRepetido = registrarModulos({
      portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['comun', 'Cache']) },
      mesas: {
        [`${RAIZ}/laboratorios/lab02/comun/mesa.ts`]: mesa('lab02/comun'),
        [`${RAIZ}/laboratorios/lab02/Cache/mesa.ts`]: mesa('lab02/Cache'),
      },
      instrumentos: {},
    });
    expect(comunRepetido.defectos).toEqual([
      '«comun» es la carpeta de lo que comparten las mesas de un laboratorio, no una mesa',
      '«Cache» no es un nombre estable para una mesa',
    ]);
  });
});

describe('buscar una escena', () => {
  const lab02 = registrarModulos(bien).laboratorios.get('lab02');

  it.each([
    ['cache/libre', 'lab02/cache', 'libre'],
    ['coherencia/libre', 'lab02/coherencia', 'libre'],
    ['cuatro-recorridos', 'lab02/cache', 'cuatro-recorridos'],
    ['dos-lectores', 'lab02/coherencia', 'dos-lectores'],
    [undefined, 'lab02/cache', 'cuatro-recorridos'],
  ])('«%s» está en %s, y se llama %s', (cita, mesa, escena) => {
    expect(lab02 === undefined ? null : buscarEscena(lab02, cita)).toEqual({ mesa, escena });
  });

  it.each([
    ['libre', '«libre» está en varias mesas de «lab02»: escribe «cache/libre» o «coherencia/libre»'],
    ['nada', 'En «lab02» no hay ninguna escena que se llame «nada»'],
    ['tlb/libre', '«lab02» no tiene ninguna mesa que se llame «tlb»'],
    ['cache/nada', 'La mesa «lab02/cache» no tiene ninguna escena que se llame «nada»'],
    ['cache/libre/otra', '«cache/libre/otra» no es una escena: se escribe «mesa/escena» o solo «escena»'],
  ])('«%s» no lleva a ningún sitio', (cita, error) => {
    expect(lab02 === undefined ? null : buscarEscena(lab02, cita)).toEqual({ error });
  });
  it('la de una mesa prevista se espera, y la de una que no está ni prevista es un error', () => {
    const conPrevistas = registrarModulos({
      ...bien,
      portadas: {
        [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache', 'coherencia'], 'orden', 'canal'),
      },
    }).laboratorios.get('lab02');
    const buscar = (cita: string) => (conPrevistas === undefined ? null : buscarEscena(conPrevistas, cita));
    expect(buscar('orden/libre')).toEqual({ prevista: 'lab02/orden' });
    expect(buscar('ordne/libre')).toEqual({
      error: '«lab02» no tiene ninguna mesa que se llame «ordne»',
    });
    expect(buscar('cache/nada')).toEqual({
      error: 'La mesa «lab02/cache» no tiene ninguna escena que se llame «nada»',
    });
    expect(buscar('cache/libre')).toEqual({ mesa: 'lab02/cache', escena: 'libre' });
    expect(buscar('los-dos-ven-cero')).toEqual({
      error:
        'En «lab02» no hay ninguna escena que se llame «los-dos-ven-cero». Si es de una mesa prevista, escribe «orden/los-dos-ven-cero» o «canal/los-dos-ven-cero»',
    });
  });

  it('avisa si un laboratorio no tiene ninguna escena al pedir la primera', () => {
    const vacio = registrarModulos({
      portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache']) },
      mesas: {},
      instrumentos: {},
    }).laboratorios.get('lab02');
    expect(vacio === undefined ? null : buscarEscena(vacio)).toEqual({
      error: '«lab02» no tiene ninguna escena',
    });
  });
});

describe('buscar una escena en un laboratorio con tres mesas que la comparten', () => {
  it('da las tres formas de citarla', () => {
    const tres = registrarModulos({
      ...bien,
      portadas: { [`${RAIZ}/laboratorios/lab02/laboratorio.ts`]: portada(['cache', 'coherencia', 'orden']) },
      mesas: { ...bien.mesas, [`${RAIZ}/laboratorios/lab02/orden/mesa.ts`]: mesa('lab02/orden', 'libre') },
    }).laboratorios.get('lab02');
    expect(tres === undefined ? null : buscarEscena(tres, 'libre')).toEqual({
      error:
        '«libre» está en varias mesas de «lab02»: escribe «cache/libre», «coherencia/libre» o «orden/libre»',
    });
  });
});

describe('buscar una escena en un instrumento', () => {
  const semaforo = mesa('ins-semaforo', 'dos-hilos', 'libre');

  it.each([
    [undefined, { escena: 'dos-hilos' }],
    ['libre', { escena: 'libre' }],
    ['nada', { error: '«ins-semaforo» no tiene ninguna escena que se llame «nada»' }],
    [
      'ins-semaforo/libre',
      { error: '«ins-semaforo» no tiene ninguna escena que se llame «ins-semaforo/libre»' },
    ],
  ])('«%s»', (cita, resultado) => {
    expect(buscarEscenaDeInstrumento(semaforo, cita)).toEqual(resultado);
  });
});

describe('reconocer una mesa registrada', () => {
  it.each([
    ['lo que devuelve registrar', mesa('lab02/cache'), true],
    ['una mesa sin registrar', mesaDeCuenta, false],
    ['nada', undefined, false],
    ['un texto', 'lab02/cache', false],
    ['un objeto con usar que no es una función', { ficha: mesaDeCuenta.ficha, usar: 'sí' }, false],
    ['un objeto sin ficha', { usar: (): null => null }, false],
    ['una ficha que no es un objeto', { ficha: 'lab02/cache', usar: (): null => null }, false],
    ['una ficha sin nombre', { ficha: {}, usar: (): null => null }, false],
    ['una ficha con un nombre que no es un texto', { ficha: { id: 2 }, usar: (): null => null }, false],
    ['una ficha nula', { ficha: null, usar: (): null => null }, false],
  ])('%s', (_, valor, esperado) => {
    expect(esMesaRegistrada(valor)).toBe(esperado);
  });
});
