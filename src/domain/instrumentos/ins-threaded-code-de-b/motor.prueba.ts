import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { listaDe, pasosDe } from './programas.ts';

function historia(configuracion: Configuracion) {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  const pilas: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
    pilas.push(estado.pila.join(' '));
  }
  return { estado, textos, pilas };
}

describe('las tres maneras', () => {
  it.each(['lista', 'arbol', 'instrucciones'] as const)('dan lo mismo con %s', (manera) => {
    expect(historia({ programa: 'una-suma', manera, x: 7, y: 4 }).estado.marco.a).toBe(107);
    expect(historia({ programa: 'una-cuenta', manera, x: 7, y: 4 }).estado.marco.a).toBe(24);
    expect(historia({ programa: 'una-cuenta', manera, x: -5, y: 9 }).estado.marco.a).toBe(-37);
  });

  it('no cuestan los mismos saltos', () => {
    const saltos = (programa: Configuracion['programa']) =>
      (['lista', 'arbol', 'instrucciones'] as const).map(
        (manera) => historia({ programa, manera, x: 7, y: 4 }).estado.saltos,
      );
    expect(saltos('una-suma')).toEqual([5, 15, 0]);
    expect(saltos('una-cuenta')).toEqual([9, 27, 0]);
  });
});

describe('la lista', () => {
  it('es la que escribe el compilador del ejemplo', () => {
    expect(
      listaDe('una-cuenta').map(({ trozo, dato }) => (dato === null ? trozo : `${trozo} ${dato}`)),
    ).toEqual(['dirección a', 'valor x', 'valor y', 'número 1', 'menos', 'por', 'número 3', 'más', 'guarda']);
  });

  it('acaba con cada nodo del árbol en su orden', () => {
    const nodos = pasosDe('una-cuenta', 'arbol').flatMap((paso) =>
      paso.tipo === 'sale' ? [paso.rama.orden] : [],
    );
    expect(nodos).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('deja las cuentas a medias en la pila', () => {
    expect(historia({ programa: 'una-cuenta', manera: 'lista', x: 7, y: 4 }).pilas).toEqual([
      'a',
      'a 7',
      'a 7 4',
      'a 7 4 1',
      'a 7 3',
      'a 21',
      'a 21 3',
      'a 24',
      '',
    ]);
  });
});

describe('los trozos', () => {
  const ver = (manera: Configuracion['manera'], id: string) =>
    motor.examinar(historia({ programa: 'una-cuenta', manera, x: 7, y: 4 }).estado, id);

  it('son los mismos siete para cualquier programa, y uno sirve varias veces', () => {
    expect(ver('lista', 'trozos')?.partes).toHaveLength(7);
    expect(ver('lista', 'trozos/valor')?.valor).toBe('usado 2 veces');
    expect(ver('lista', 'trozos/menos')?.valor).toBe('usado 1 vez');
    expect(
      motor.examinar(motor.iniciar({ programa: 'una-suma', manera: 'lista', x: 7, y: 4 }), 'trozos/por')
        ?.valor,
    ).toBe('sin usar');
  });

  it('cada orden de la lista es la dirección de uno', () => {
    expect(ver('lista', 'programa/3')?.relaciones).toMatchObject([
      { tipo: 'apunta', hacia: 'trozos/numero' },
    ]);
  });

  it('con el árbol y con instrucciones no hay', () => {
    expect([ver('arbol', 'trozos'), ver('instrucciones', 'trozos/valor')]).toEqual([null, null]);
  });
});

describe('el árbol', () => {
  /** Cada nodo que dan las piezas, con cómo está tras unos pasos. */
  const nodos = (pasos: number): readonly string[] => {
    let estado = motor.iniciar({ programa: 'una-suma', manera: 'arbol', x: 7, y: 4 });
    for (let paso = 0; paso < pasos; paso++) estado = motor.reducir(estado, { tipo: 'sigue' }).estado;
    return (motor.examinar(estado, 'programa')?.partes ?? []).map((id) => {
      const pieza = motor.examinar(estado, id);
      return `${id.slice('programa/'.length)} ${pieza?.valor ?? 'no está'}`;
    });
  };

  it('dice de cada nodo si se ha entrado y en qué puesto se ha acabado', () => {
    expect(nodos(0)).toEqual([
      '0 `=`, sin entrar',
      '0-0 `a`, sin entrar',
      '0-1 `+`, sin entrar',
      '0-1-0 `x`, sin entrar',
      '0-1-1 `100`, sin entrar',
    ]);
    expect(nodos(5)).toEqual([
      '0 `=`, a medias',
      '0-0 `a`, el 1.º en acabar',
      '0-1 `+`, a medias',
      '0-1-0 `x`, a medias',
      '0-1-1 `100`, sin entrar',
    ]);
    expect(nodos(15).map((nodo) => nodo.split(', ')[1])).toEqual([
      'el 5.º en acabar',
      'el 1.º en acabar',
      'el 4.º en acabar',
      'el 2.º en acabar',
      'el 3.º en acabar',
    ]);
  });

  it('cada nodo necesita los que cuelgan de él', () => {
    const estado = motor.iniciar({ programa: 'una-suma', manera: 'arbol', x: 7, y: 4 });
    expect(
      motor.examinar(estado, 'programa/0-1')?.relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`),
    ).toEqual(['necesita programa/0-1-0', 'necesita programa/0-1-1']);
  });
});

it('se cuenta lo que hace cada paso', () => {
  expect(historia({ programa: 'una-suma', manera: 'instrucciones', x: 7, y: 4 }).textos).toEqual([
    'Ejecuta `mov x, r0` y sigue por la de detrás.',
    'Ejecuta `add $100, r0` y sigue por la de detrás.',
    'Ejecuta `mov r0, a` y sigue por la de detrás.',
  ]);
  const { textos } = historia({ programa: 'una-suma', manera: 'arbol', x: 7, y: 4 });
  expect(textos[0]).toBe(
    'Llama para entrar en el nodo `=` y mira de qué clase es. Antes de hacer lo suyo hay que bajar.',
  );
  expect(textos[2]).toBe(
    'Hace lo del nodo `a` y vuelve arriba. Deja en la pila la dirección de la variable.',
  );
});

it('las variables se quedan entre dos cifras', () => {
  const estado = motor.iniciar({ programa: 'una-suma', manera: 'lista', x: 1000, y: Number.NaN });
  expect([estado.x, estado.y]).toEqual([99, 0]);
  expect(motor.reducir(estado, { tipo: 'cambia-una-variable', cual: 'y', valor: -7.9 }).estado.y).toBe(-7);
});
