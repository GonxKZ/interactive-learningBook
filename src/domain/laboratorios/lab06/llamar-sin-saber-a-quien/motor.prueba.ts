import { describe, expect, it } from 'vitest';
import type { Estado } from './estado.ts';
import type { Franja } from './maquina.ts';
import { motor } from './motor.ts';
import type { Accion, Suceso } from './sucesos.ts';
import type { Configuracion, Modo } from './tipos.ts';

const MODOS = {
  c: { lenguaje: 'c', llamada: 'tabla' },
  cpp: { lenguaje: 'cpp', llamada: 'virtual' },
  java: { lenguaje: 'java', llamada: 'virtual' },
  rust: { lenguaje: 'rust', llamada: 'dyn' },
} as const satisfies Record<string, Modo>;

const basica: Configuracion = {
  franjas: [MODOS.c, MODOS.cpp, MODOS.java, MODOS.rust],
  figuras: [
    { tipo: 'circulo', medidas: [1] },
    { tipo: 'rectangulo', medidas: [2, 3] },
    { tipo: 'triangulo', medidas: [3, 4] },
  ],
  operaciones: 1,
  familia: 'forma',
  ajuste: true,
};

const PASO: Accion = { tipo: 'paso' };

function seguir(
  configuracion: Configuracion,
  acciones: readonly Accion[],
): { estado: Estado; sucesos: readonly Suceso[] } {
  let estado = motor.iniciar(configuracion);
  let sucesos: readonly Suceso[] = [];
  for (const accion of acciones) ({ estado, sucesos } = motor.reducir(estado, accion));
  return { estado, sucesos };
}

function hastaElFinal(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const franja = (estado: Estado, id: string) => {
  const encontrada = estado.franjas.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No está la franja ${id}`);
  return encontrada;
};

const conModo = (modo: Modo, cambios: Partial<Configuracion> = {}): Configuracion => ({
  ...basica,
  franjas: [modo],
  ...cambios,
});

describe('`std::function`', () => {
  const FUNCTION: Modo = { lenguaje: 'cpp', llamada: 'function' };
  const dentro = conModo(FUNCTION);
  const conId = conModo(FUNCTION, { familia: 'nombrado-y-forma' });

  it('lleva la dirección de la función en el propio elemento: basta un turno de lecturas', () => {
    const { estado } = seguir(dentro, [{ tipo: 'llamada' }]);
    const { llamada, mundo, areas } = franja(estado, 'cpp');
    expect(llamada).toMatchObject({ lecturas: 2, cadena: 1, saltos: 1, bloques: 2 });
    expect(mundo.bytesPorElemento).toBe(32);
    expect(areas).toEqual([Math.PI]);
  });

  it('guarda dentro las figuras de hasta dieciséis bytes y pide memoria para las demás', () => {
    const sitios = (configuracion: Configuracion) =>
      franja(motor.iniciar(configuracion), 'cpp')
        .mundo.bloques.filter(({ papel }) => papel === 'objeto')
        .map(({ padre, tamano }) => [padre, tamano]);
    expect(sitios(dentro)).toEqual([
      ['cpp/caja-1', 8],
      ['cpp/caja-2', 16],
      ['cpp/caja-3', 16],
    ]);
    expect(sitios(conId)).toEqual([
      ['cpp/caja-1', 16],
      ['cpp', 24],
      ['cpp', 24],
    ]);
  });

  it('necesita una lectura más si la figura está fuera', () => {
    const { estado } = seguir(conId, [{ tipo: 'llamada' }, { tipo: 'llamada' }]);
    expect(franja(estado, 'cpp').llamada).toMatchObject({ lecturas: 3, cadena: 2, saltos: 1 });
    expect(franja(estado, 'cpp').areas).toEqual([Math.PI, 6]);
  });

  it('recibe la dirección del elemento, aunque la figura esté fuera', () => {
    let estado = motor.iniciar(conId);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, accion));
      expect(motor.invariantes.filter(({ seCumple }) => !seCumple(estado))).toEqual([]);
    }
  });

  it('mira si está vacía, y eso no toca ningún registro', () => {
    const { estado, sucesos } = seguir(dentro, [PASO]);
    expect(Object.keys(franja(estado, 'cpp').registros).toSorted()).toEqual(['destino', 'rdi', 'rip']);
    expect(sucesos[0]?.tipo === 'lee' ? sucesos[0].piezas : []).toEqual([
      'cpp/caja-1/gestor',
      'cpp/caja-1/llamar',
      'cpp/procesador/destino',
      'cpp/procesador/rdi',
    ]);
  });
});

describe('una llamada de una vez', () => {
  it('solo señala lo que ha cambiado, aunque por el camino se haya leído más', () => {
    const iguales: Configuracion = {
      ...basica,
      figuras: [
        { tipo: 'circulo', medidas: [1] },
        { tipo: 'circulo', medidas: [2] },
      ],
    };
    const { estado: antes } = seguir(iguales, [{ tipo: 'llamada' }]);
    const { estado: despues, sucesos } = seguir(iguales, [{ tipo: 'llamada' }, { tipo: 'llamada' }]);
    const citadas = sucesos.flatMap((suceso) => ('piezas' in suceso ? suceso.piezas : []));
    expect(citadas).toContain('java/suma');
    // Los dos círculos acaban en la misma función, así que ese registro termina igual que estaba.
    expect(citadas).not.toContain('java/procesador/rax');
    for (const id of citadas) {
      expect(motor.examinar(despues, id), id).not.toEqual(motor.examinar(antes, id));
    }
  });
});

describe('una lista por tipo', () => {
  it('cuenta los elementos de cada lista por separado', () => {
    const { sucesos } = seguir(
      {
        ...basica,
        franjas: [{ lenguaje: 'cpp', llamada: 'final' }],
        figuras: [
          { tipo: 'circulo', medidas: [1] },
          { tipo: 'rectangulo', medidas: [2, 3] },
          { tipo: 'circulo', medidas: [2] },
        ],
      },
      [{ tipo: 'llamada' }, { tipo: 'llamada' }, { tipo: 'llamada' }],
    );
    // Los dos círculos van en su lista. El rectángulo es el primero de la suya.
    expect(sucesos[0]).toMatchObject({ tipo: 'lee', figura: 'rectangulo', numero: 1 });
  });
});

describe('una llamada en cada lenguaje', () => {
  it('lee tres palabras en cadena en C y en C++, cuatro en Java y dos en Rust', () => {
    const { estado } = seguir({ ...basica, figuras: [{ tipo: 'circulo', medidas: [1] }] }, [
      { tipo: 'llamada' },
    ]);
    expect(estado.franjas.map(({ id, llamada }) => [id, llamada.cadena])).toEqual([
      ['c', 3],
      ['cpp', 3],
      ['java', 4],
      ['rust', 2],
    ]);
    // En Rust, las dos palabras del elemento se leen a la vez: son tres lecturas en dos turnos.
    expect(estado.franjas.map(({ llamada }) => llamada.lecturas)).toEqual([3, 3, 4, 3]);
    expect(estado.franjas.map(({ llamada }) => llamada.saltos)).toEqual([1, 1, 2, 1]);
  });

  it('se ahorra una lectura en C si la dirección de la función está en el propio objeto', () => {
    const { estado } = seguir(conModo({ lenguaje: 'c', llamada: 'funcion-en-el-objeto' }), [
      { tipo: 'llamada' },
    ]);
    expect(franja(estado, 'c').llamada).toMatchObject({ lecturas: 2, cadena: 2, saltos: 1 });
  });

  it('necesita dos lecturas más en Java si la llamada pasa por una interfaz', () => {
    const { estado } = seguir(conModo(MODOS.java, { familia: 'nombrado-y-forma' }), [{ tipo: 'llamada' }]);
    expect(franja(estado, 'java').llamada).toMatchObject({ lecturas: 9, cadena: 6, saltos: 2 });
  });

  it.each([
    [{ lenguaje: 'c', llamada: 'directa' }, 1],
    [{ lenguaje: 'cpp', llamada: 'final' }, 1],
    [{ lenguaje: 'cpp', llamada: 'plantilla' }, 0],
    [{ lenguaje: 'java', llamada: 'final' }, 1],
    [{ lenguaje: 'rust', llamada: 'generico' }, 0],
  ] as const)('no salta a ninguna parte cuando el tipo se sabe: %o', (modo, lecturas) => {
    const { estado } = seguir(conModo(modo), [{ tipo: 'llamada' }]);
    const [unica] = estado.franjas;
    expect(unica?.llamada).toMatchObject({ lecturas, cadena: lecturas, saltos: 0 });
  });
});

describe('la suma', () => {
  it('es la misma en los cuatro lenguajes y es la suma de las áreas', () => {
    const estado = hastaElFinal(basica);
    expect(estado.franjas.map(({ suma }) => suma)).toEqual([
      Math.PI + 12,
      Math.PI + 12,
      Math.PI + 12,
      Math.PI + 12,
    ]);
    expect(motor.siguiente(estado)).toBeNull();
  });

  it('recorre cada tipo por separado cuando hay una lista para cada uno', () => {
    const figuras = [
      { tipo: 'circulo', medidas: [1] },
      { tipo: 'rectangulo', medidas: [2, 3] },
      { tipo: 'circulo', medidas: [2] },
    ] as const;
    const { estado } = seguir(conModo({ lenguaje: 'rust', llamada: 'generico' }, { figuras }), [
      { tipo: 'llamada' },
      { tipo: 'llamada' },
    ]);
    expect(franja(estado, 'rust').areas).toEqual([Math.PI, Math.PI * 4]);
  });
});

describe('cada paso', () => {
  it('avanza a la vez en todas las franjas y espera a la que va más atrás', () => {
    const { estado, sucesos } = seguir(basica, [PASO, PASO, PASO, PASO, PASO]);
    expect(estado.franjas.map(({ id, terminada }) => [id, terminada])).toEqual([
      ['c', true],
      ['cpp', true],
      ['java', false],
      ['rust', true],
    ]);
    expect(sucesos.map(({ tipo }) => tipo)).toEqual(['calcula', 'calcula', 'lee']);
    const despues = seguir(
      basica,
      Array.from({ length: 7 }, () => PASO),
    ).estado;
    expect(despues.llamada).toBe(0);
    expect(motor.reducir(despues, PASO).estado.llamada).toBe(1);
  });

  it('deja en cada registro lo que ha leído, con las direcciones de Java ya descomprimidas', () => {
    const { estado } = seguir(basica, [PASO, PASO, PASO]);
    const direccion = (id: string) => {
      const [nombre = ''] = id.split('/');
      const { bloques, funciones } = franja(estado, nombre).mundo;
      return [...bloques, ...funciones].find((una) => una.id === id)?.direccion ?? 0;
    };
    expect(franja(estado, 'cpp').registros).toEqual({
      rdi: direccion('cpp/objeto-1'),
      rax: direccion('cpp/tabla-circulo') + 16,
      destino: direccion('cpp/funcion-circulo-area'),
      rip: direccion('cpp/sumar'),
    });
    expect(franja(estado, 'java').registros).toEqual({
      rsi: direccion('java/objeto-1'),
      rax: direccion('java/clase-circulo'),
      rip: direccion('java/reparto'),
    });
  });
});

describe('el reparto de Java', () => {
  const seguirJava = (familia: Configuracion['familia'], pasos: number) =>
    seguir(
      conModo(MODOS.java, { familia }),
      Array.from({ length: pasos }, () => PASO),
    );

  it('el bucle solo lee la lista: lo demás lo busca un trozo de código que está fuera de él', () => {
    const { mundo } = franja(motor.iniciar(conModo(MODOS.java)), 'java');
    const ordenes = (id: string) =>
      mundo.funciones.find((una) => una.id === id)?.ordenes.map(({ tipo }) => tipo);
    expect(ordenes('java/sumar')).toEqual(['leer', 'saltar']);
    expect(ordenes('java/reparto')).toEqual(['leer', 'leer', 'leer', 'saltar']);
  });

  it('tarda siete pasos, y nueve si `Forma` es una interfaz', () => {
    const pasos = (familia: Configuracion['familia']) => {
      const { estado } = seguir(conModo(MODOS.java, { familia }), [{ tipo: 'llamada' }]);
      return franja(estado, 'java').pasos;
    };
    expect([pasos('forma'), pasos('forma-y-nombrado'), pasos('nombrado-y-forma')]).toEqual([7, 7, 9]);
  });

  it('recibe en `rax` dónde está lo que se busca, y solo si hay que buscarlo', () => {
    const conInterfaz = seguirJava('nombrado-y-forma', 2);
    expect(conInterfaz.sucesos).toMatchObject([
      { tipo: 'salta', papel: 'reparto', deja: [{ registro: 'rax', lleva: 'Lo que se busca' }] },
    ]);
    expect(franja(conInterfaz.estado, 'java').funcion).toBe('java/reparto');
    const porTabla = seguirJava('forma', 2);
    expect(porTabla.sucesos).toMatchObject([{ tipo: 'salta', papel: 'reparto', deja: [] }]);
    expect(franja(porTabla.estado, 'java').registros).not.toHaveProperty('rax');
  });
});

describe('`rip` dice dónde está el procesador', () => {
  it('no se mueve al leer la dirección de la función, solo al saltar', () => {
    const rip = (pasos: number, configuracion: Configuracion): string | undefined => {
      const { estado } = seguir(
        configuracion,
        Array.from({ length: pasos }, () => PASO),
      );
      const { mundo, registros } = franja(estado, 'cpp');
      return mundo.funciones.find(({ direccion }) => direccion === registros['rip'])?.id;
    };
    const una = conModo(MODOS.cpp);
    expect([0, 3, 4].map((pasos) => rip(pasos, una))).toEqual([
      'cpp/sumar',
      'cpp/sumar',
      'cpp/funcion-circulo-area',
    ]);
    const dos = conModo(MODOS.cpp, { familia: 'nombrado-y-forma' });
    expect([4, 5].map((pasos) => rip(pasos, dos))).toEqual([
      'cpp/ajuste-circulo-area',
      'cpp/funcion-circulo-area',
    ]);
  });
});

describe('dos bases en C++', () => {
  const dosBases: Configuracion = conModo(MODOS.cpp, { familia: 'nombrado-y-forma' });

  it('pasa por un ajuste que resta dieciséis a `this` antes de llegar a la función', () => {
    const { estado, sucesos } = seguir(dosBases, [PASO, PASO, PASO, PASO, PASO]);
    expect(sucesos).toMatchObject([{ tipo: 'resta', cuanto: 16 }]);
    const cpp = franja(estado, 'cpp');
    expect(cpp.registros['rdi']).toBe(cpp.mundo.visitas[0]?.principio);
    expect(cpp.funcion).toBe('cpp/funcion-circulo-area');
    expect(franja(motor.reducir(estado, PASO).estado, 'cpp').areas).toEqual([Math.PI]);
  });

  it('no hace falta ningún ajuste si `Forma` es la primera base', () => {
    const { sucesos } = seguir({ ...dosBases, familia: 'forma-y-nombrado' }, [PASO, PASO, PASO, PASO, PASO]);
    expect(sucesos).toMatchObject([{ tipo: 'calcula', area: Math.PI }]);
  });

  it('sin el ajuste, la función lee dieciséis bytes más allá y sale otra área', () => {
    const estado = hastaElFinal({ ...dosBases, ajuste: false });
    const cpp = franja(estado, 'cpp');
    expect(cpp.areas).toEqual([0, 0, 0]);
    const rotos = motor.invariantes.filter(({ seCumple }) => !seCumple(estado));
    expect(rotos.length).toBeGreaterThan(0);
    expect(rotos.every(({ exigible }) => exigible?.(estado) === false)).toBe(true);
  });
});

describe('leer con el dedo', () => {
  it('avanza si se toca la palabra que toca leer', () => {
    const { estado, sucesos } = seguir(basica, [{ tipo: 'tocar', pieza: 'cpp/lista/1' }]);
    expect(sucesos).toMatchObject([{ tipo: 'lee', idea: 'elemento' }]);
    expect(franja(estado, 'cpp').registros).toHaveProperty('rdi');
    expect(Object.keys(franja(estado, 'c').registros)).toEqual(['rip']);
  });

  it('explica con qué se cuenta si se toca otra cosa, y no mueve nada', () => {
    const antes = motor.iniciar(basica);
    const { estado, sucesos } = motor.reducir(antes, { tipo: 'tocar', pieza: 'cpp/tabla-circulo/area' });
    expect(estado).toBe(antes);
    expect(sucesos).toMatchObject([{ tipo: 'no-es-esa' }]);
  });

  it('salta al tocar la función a la que lleva la dirección que se acaba de leer', () => {
    const { estado } = seguir(basica, [
      { tipo: 'tocar', pieza: 'rust/lista/1-tabla' },
      { tipo: 'tocar', pieza: 'rust/tabla-circulo/area' },
      { tipo: 'tocar', pieza: 'rust/funcion-circulo-area' },
      { tipo: 'tocar', pieza: 'rust/objeto-1/r' },
    ]);
    expect(franja(estado, 'rust')).toMatchObject({ terminada: true, areas: [Math.PI] });
  });

  it('dice con qué registros se cuenta y qué falta', () => {
    const { sucesos } = seguir(basica, [
      { tipo: 'tocar', pieza: 'cpp/lista/1' },
      { tipo: 'tocar', pieza: 'cpp/funcion-circulo-area' },
    ]);
    expect(sucesos).toEqual([
      {
        tipo: 'no-es-esa',
        en: 'C++',
        tocada: '`Circulo::area`',
        registros: [{ registro: 'rdi', lleva: 'Círculo 1' }],
        falta: 'leer',
      },
    ]);
  });

  it('no hace nada cuando ya no quedan llamadas', () => {
    const acabada = hastaElFinal(basica);
    for (const accion of [
      { tipo: 'tocar', pieza: 'cpp/lista/1' },
      { tipo: 'avanzar', franja: 'cpp' },
      { tipo: 'llamada' },
    ] as const) {
      expect(motor.reducir(acabada, accion)).toEqual({ estado: acabada, sucesos: [{ tipo: 'acabado' }] });
    }
  });

  it('dice que no hay tal pieza si no existe', () => {
    const { sucesos } = seguir(basica, [{ tipo: 'tocar', pieza: 'cpp/nada' }]);
    expect(sucesos).toEqual([{ tipo: 'no-existe', pieza: 'cpp/nada' }]);
  });
});

describe('una franja sola', () => {
  it('avanza sin mover a las demás y espera al acabar su llamada', () => {
    const solo: Accion = { tipo: 'avanzar', franja: 'rust' };
    const { estado, sucesos } = seguir(basica, [solo, solo, solo, solo, solo]);
    expect(franja(estado, 'rust').terminada).toBe(true);
    expect(Object.keys(franja(estado, 'java').registros)).toEqual(['rip']);
    expect(sucesos).toMatchObject([{ tipo: 'espera' }]);
    const otraVez = motor.reducir(estado, solo);
    expect(otraVez.estado).toBe(estado);
  });

  it('dice que no está si no está', () => {
    const { sucesos } = seguir(conModo(MODOS.c), [{ tipo: 'avanzar', franja: 'rust' }]);
    expect(sucesos).toEqual([{ tipo: 'no-existe', pieza: 'rust' }]);
  });
});

describe('los extremos', () => {
  it('no tiene nada que hacer con una lista vacía', () => {
    const vacia = motor.iniciar({ ...basica, figuras: [] });
    expect(motor.siguiente(vacia)).toBeNull();
    expect(motor.reducir(vacia, PASO).sucesos).toEqual([{ tipo: 'acabado' }]);
    expect(franja(vacia, 'cpp')).toMatchObject({ funcion: 'cpp/sumar', terminada: true, tocados: [] });
  });

  it('empieza cada llamada sin haber tocado nada', () => {
    const { estado } = seguir({ ...basica, figuras: basica.figuras.slice(0, 1) }, []);
    expect(estado.franjas.map(({ tocados }) => tocados)).toEqual([[], [], [], []]);
  });

  it('distingue dos franjas del mismo lenguaje', () => {
    const estado = motor.iniciar({
      ...basica,
      franjas: [
        { lenguaje: 'rust', llamada: 'dyn' },
        { lenguaje: 'rust', llamada: 'generico' },
      ],
    });
    expect(estado.franjas.map(({ id }) => id)).toEqual(['rust', 'rust-2']);
  });

  it('limita las operaciones a las cuatro que hay', () => {
    const muchas = motor.iniciar({ ...basica, operaciones: 9 });
    expect(
      franja(muchas, 'c').mundo.palabras.filter(({ bloque }) => bloque === 'c/tabla-circulo'),
    ).toHaveLength(4);
    const ninguna = motor.iniciar({ ...basica, operaciones: 0 });
    expect(
      franja(ninguna, 'c').mundo.palabras.filter(({ bloque }) => bloque === 'c/tabla-circulo'),
    ).toHaveLength(1);
  });
});

describe('los invariantes', () => {
  const rotos = (estado: Estado): readonly string[] =>
    motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  const conFranja = (estado: Estado, id: string, cambios: Partial<Franja>): Estado => ({
    ...estado,
    franjas: estado.franjas.map((una) => (una.id === id ? { ...una, ...cambios } : una)),
  });

  it('notan una suma que no cuadra, aunque solo sea en una franja', () => {
    const { estado } = seguir(basica, [{ tipo: 'llamada' }]);
    expect(rotos(estado)).toEqual([]);
    expect(rotos(conFranja(estado, 'java', { suma: 1 }))).toEqual([
      'cada franja ha sumado las áreas de las figuras que ya ha visitado',
    ]);
  });

  it('notan que se está ejecutando la función de otra figura', () => {
    const { estado } = seguir(basica, [{ tipo: 'llamada' }]);
    const { mundo, registros } = franja(estado, 'rust');
    const otra = mundo.funciones.find(({ id }) => id === 'rust/funcion-rectangulo-area');
    const enOtra = { funcion: otra?.id ?? '', registros: { ...registros, rip: otra?.direccion ?? 0 } };
    expect(rotos(conFranja(estado, 'rust', enOtra))).toEqual([
      'la función que se ejecuta es la del tipo del objeto',
    ]);
  });

  it('notan que `rip` se ha quedado atrás', () => {
    const { estado } = seguir(basica, [{ tipo: 'llamada' }]);
    const { registros } = franja(estado, 'java');
    expect(rotos(conFranja(estado, 'java', { registros: { ...registros, rip: 1 } }))).toEqual([
      '`rip` lleva a la función en la que está el procesador',
    ]);
  });

  it('notan que `this` llega mal, y solo en C++', () => {
    const { estado } = seguir(basica, [{ tipo: 'llamada' }]);
    const mal = (de: Estado, id: string): Estado =>
      conFranja(de, id, { registros: { ...franja(de, id).registros, rdi: 1 } });
    expect(rotos(mal(estado, 'cpp'))).toEqual(['cada función de C++ recibe la dirección que espera']);
    expect(rotos(mal(estado, 'c'))).toEqual([]);
    const { estado: enElBucle } = seguir(basica, []);
    expect(rotos(mal(enElBucle, 'cpp'))).toEqual([]);
  });
});
