import { describe, expect, it } from 'vitest';
import { avanzar, iniciar, recoger } from './maquina.ts';
import { examinar, piezas } from './piezas.ts';
import type { Configuracion, Estado, Operacion } from './tipos.ts';

const SACAR: Operacion = { tipo: 'sacar' };
const LEER: Operacion = { tipo: 'leer' };
const meter = (valor: number): Operacion => ({ tipo: 'meter', valor });
const publicar = (valor: number): Operacion => ({ tipo: 'publicar', valor });

const empezar = (cambios: Partial<Configuracion>): Estado =>
  iniciar({ estructura: 'pila', recuperacion: 'nunca', hilos: [], inicial: [], turnos: [], ...cambios });

function mover(estado: Estado, ...hilos: readonly number[]): Estado {
  return hilos.reduce((actual, hilo) => {
    const avance = avanzar(actual, hilo);
    if (avance === null) throw new Error(`el hilo ${hilo} no puede avanzar`);
    return avance.estado;
  }, estado);
}

const pila = empezar({ recuperacion: 'peligro', hilos: [[SACAR, meter(5)], [SACAR]], inicial: [1, 2] });
const lectura = empezar({
  estructura: 'publicado',
  recuperacion: 'epocas',
  hilos: [[LEER], [publicar(2)]],
  inicial: [1],
});

const valor = (estado: Estado, id: string): string | undefined => examinar(estado, id)?.valor;
const explicacion = (estado: Estado, id: string): string | undefined => examinar(estado, id)?.explicacion;
const apunta = (estado: Estado, id: string): readonly string[] =>
  examinar(estado, id)?.relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`) ?? [];

describe('qué piezas hay', () => {
  it('las que tienen sentido en cada estructura', () => {
    expect(piezas(pila)).toEqual(['hilo-1', 'hilo-2', 'cabeza', 'nodo-a', 'nodo-b', 'retirados', 'fila']);
    expect(piezas(lectura)).toEqual(['hilo-1', 'hilo-2', 'cabeza', 'nodo-a', 'retirados', 'epoca', 'fila']);
    expect(piezas(empezar({ estructura: 'cola' }))).toEqual(['cabeza', 'final', 'nodo-a', 'fila']);
    expect(piezas(empezar({ estructura: 'cola', recuperacion: 'rcu' }))).toContain('retirados');
    for (const recuperacion of ['nunca', 'inmediata', 'contador'] as const) {
      expect(piezas(empezar({ recuperacion }))).toEqual(['cabeza', 'fila']);
    }
  });

  it('todas se pueden mirar, con sus partes, y lo demás no existe', () => {
    for (const estado of [pila, mover(pila, 1, 1, 1, 1), lectura, mover(lectura, 1, 1, 2, 2, 2)]) {
      const pendientes = [...piezas(estado)];
      for (let id = pendientes.pop(); id !== undefined; id = pendientes.pop()) {
        const pieza = examinar(estado, id);
        expect(pieza?.id).toBe(id);
        for (const parte of pieza?.partes ?? []) expect(examinar(estado, parte)?.padre).toBe(id);
        pendientes.push(...(pieza?.partes ?? []));
      }
    }
    const inventadas = [
      'hilo-0',
      'hilo-3',
      'hilo-01',
      'x-hilo-1',
      'nodo-c',
      'final',
      'epoca',
      'nada',
      'hilo-1/nada',
      'hilo-1/operacion-0',
      'hilo-1/operacion-3',
      'hilo-1/operacion-x',
      'hilo-1/registro-viejo',
      'hilo-1/registro-otro',
      'hilo-1/cajon/x',
    ];
    expect(inventadas.filter((id) => examinar(pila, id) !== null)).toEqual([]);
    expect(examinar(empezar({ hilos: [[]] }), 'hilo-1/peligro')).toBeNull();
    expect(examinar(empezar({ recuperacion: 'contador' }), 'retirados')).toBeNull();
  });
});

describe('un hilo', () => {
  it('dice qué va a hacer, qué está haciendo o que ha acabado', () => {
    expect(valor(pila, 'hilo-2')).toBe('Va a hacer `sacar()`');
    expect(explicacion(pila, 'hilo-2')).toBe(
      'Lo siguiente: `viejo = cabeza.load(); if (!viejo) { peligro[yo] = nullptr; return vacia; }`.',
    );
    const haciendo = mover(pila, 2);
    expect(valor(haciendo, 'hilo-2')).toBe('Haciendo `sacar()`');
    const acabado = mover(haciendo, 2, 2, 2, 2, 2);
    expect(valor(acabado, 'hilo-2')).toBe('Ha acabado');
    expect(explicacion(acabado, 'hilo-2')).toBe('No va a hacer nada más.');
    const roto: Estado = { ...pila, rotura: { hilo: 1, direccion: 'A' } };
    expect([valor(roto, 'hilo-1'), explicacion(roto, 'hilo-1')]).toEqual([
      'Ha leído memoria liberada',
      'No va a hacer nada más.',
    ]);
    expect(valor(roto, 'hilo-2')).toBe('Va a hacer `sacar()`');
  });

  it('se compone de sus operaciones, lo que se ha guardado, sus punteros de peligro y su cajón', () => {
    const estado = mover(pila, 1, 1, 1, 1);
    expect(examinar(estado, 'hilo-1')).toMatchObject({ nombre: 'Hilo 1', ingles: 'thread', padre: null });
    expect(examinar(estado, 'hilo-1')?.partes).toEqual([
      'hilo-1/operacion-1',
      'hilo-1/operacion-2',
      'hilo-1/registro-viejo',
      'hilo-1/registro-siguiente',
      'hilo-1/peligro',
      'hilo-1/cajon',
    ]);
    expect(examinar(empezar({ hilos: [[]] }), 'hilo-1')?.partes).toEqual(['hilo-1/cajon']);
    expect(apunta(estado, 'hilo-1')).toEqual(['protege nodo-a']);
    expect(examinar(estado, 'hilo-1')?.relaciones[0]?.explicacion).toBe(
      'Lo tiene anotado, y mientras no lo borre nadie puede liberarlo.',
    );
  });

  it('cada operación dice cómo va', () => {
    const conDos = empezar({ hilos: [[meter(5), SACAR, SACAR]] });
    expect(valor(conDos, 'hilo-1/operacion-1')).toBe('Por hacer');
    expect(valor(mover(conDos, 1), 'hilo-1/operacion-1')).toBe('A medias');
    const fin = mover(conDos, 1, 1, 1, 1, 1, 1, 1);
    expect([1, 2, 3].map((cual) => valor(fin, `hilo-1/operacion-${cual}`))).toEqual([
      'Hecha',
      'Ha devuelto 5',
      'No había nada',
    ]);
    expect(examinar(fin, 'hilo-1/operacion-1')).toMatchObject({
      padre: 'hilo-1',
      nombre: '`meter(5)`, del hilo 1',
      explicacion: 'Tiene 2 pasos, y entre dos de ellos puede colarse cualquier otro hilo.',
    });
    const leido = mover(
      empezar({ estructura: 'publicado', hilos: [[LEER, publicar(2)]], inicial: [1] }),
      1,
      1,
      1,
      1,
      1,
    );
    expect([1, 2].map((cual) => valor(leido, `hilo-1/operacion-${cual}`))).toEqual([
      'Ha devuelto 1',
      'Hecha',
    ]);
  });
});

describe('lo que se ha guardado un hilo', () => {
  it('se llama como en el código y dice qué es', () => {
    const cola = mover(empezar({ estructura: 'cola', hilos: [[meter(5)], [SACAR]] }), 1, 1, 1, 2);
    expect(examinar(cola, 'hilo-1/registro-nuevo')).toMatchObject({
      padre: 'hilo-1',
      nombre: '`nuevo`, del hilo 1',
      valor: 'B',
      explicacion: 'El nodo que ha pedido. Hasta que lo enlace, no lo conoce nadie más.',
    });
    expect(examinar(cola, 'hilo-1/registro-final')).toMatchObject({
      nombre: '`ultimo`, del hilo 1',
      valor: 'A',
      explicacion: 'Lo que había en el final cuando lo leyó. Puede haber cambiado desde entonces.',
    });
    expect(examinar(cola, 'hilo-1/registro-siguiente')).toMatchObject({
      nombre: '`sig`, del hilo 1',
      valor: 'Nada',
      explicacion: 'Lo que había detrás de ese nodo cuando lo miró.',
    });
    expect(examinar(cola, 'hilo-2/registro-viejo')).toMatchObject({
      nombre: '`viejo`, del hilo 2',
      explicacion: 'Lo que había en la cabeza cuando la leyó. Puede haber cambiado desde entonces.',
    });
    expect(apunta(cola, 'hilo-1/registro-nuevo')).toEqual(['apunta nodo-b']);
    expect(apunta(cola, 'hilo-1/registro-siguiente')).toEqual([]);
  });

  it('avisa si el nodo se ha liberado o si en su sitio hay otro', () => {
    const inicio = empezar({
      recuperacion: 'inmediata',
      hilos: [[SACAR], [SACAR, meter(4)]],
      inicial: [1, 2],
    });
    const liberado = mover(inicio, 1, 2, 2, 2, 2);
    expect(explicacion(liberado, 'hilo-1/registro-viejo')).toMatch(
      /desde entonces\. A ya se ha liberado\.$/u,
    );
    expect(explicacion(mover(liberado, 2), 'hilo-1/registro-viejo')).toMatch(
      /entonces\. En A hay ahora otro nodo\.$/u,
    );
  });
});

describe('un nodo', () => {
  it('dice cómo está, cuánto vale y quién tiene su dirección', () => {
    const estado = mover(pila, 1, 2, 2, 2, 2, 2);
    expect(examinar(estado, 'nodo-a')).toMatchObject({
      nombre: 'Nodo A',
      ingles: 'node',
      valor: 'En uso',
      cifras: [
        { nombre: 'Valor', valor: '1' },
        { nombre: 'Veces que se ha pedido esta dirección', valor: '1' },
        { nombre: 'Hilos con un puntero a él', valor: '1 y 2' },
      ],
    });
    expect(apunta(estado, 'nodo-a')).toEqual(['apunta nodo-b']);
    expect(apunta(estado, 'nodo-b')).toEqual([]);
    const retirado = mover(estado, 2);
    expect(valor(retirado, 'nodo-a')).toBe('Retirado, sin liberar');
    expect(explicacion(retirado, 'nodo-a')).toContain('algún hilo puede tener todavía su dirección');
    const libre = recoger(retirado)?.estado ?? retirado;
    expect(valor(libre, 'nodo-a')).toBe('Liberado');
    expect(explicacion(libre, 'nodo-a')).toContain('está en un cajón');
    expect(examinar(pila, 'nodo-b')?.cifras?.at(-1)?.valor).toBe('Ninguno');
    expect(explicacion(pila, 'nodo-b')).toBe(
      'Un trozo de memoria con un valor y la dirección del que va detrás.',
    );
  });
});

describe('los punteros compartidos', () => {
  it('la cabeza dice a qué se llega desde ella', () => {
    expect(examinar(pila, 'cabeza')).toMatchObject({
      nombre: 'La cabeza',
      ingles: 'head',
      valor: 'A',
      explicacion: 'Desde aquí se llega a 1 y 2, por ese orden.',
    });
    expect(apunta(pila, 'cabeza')).toEqual(['apunta nodo-a']);
    expect(examinar(empezar({}), 'cabeza')).toMatchObject({
      valor: 'Nada',
      explicacion: 'No hay nada guardado.',
    });
  });

  it('con uno solo no habla de ningún orden', () => {
    expect(explicacion(empezar({ inicial: [7] }), 'cabeza')).toBe(
      'Desde aquí se llega al 7, y detrás no hay nada.',
    );
  });

  it('si el nodo al que apuntan está liberado, lo dicen', () => {
    const cola = empezar({ estructura: 'cola', inicial: [1] });
    const conLibre = (direccion: string): Estado => ({
      ...cola,
      nodos: cola.nodos.map((nodo) => (nodo.direccion === direccion ? { ...nodo, estado: 'libre' } : nodo)),
    });
    expect(explicacion(conLibre('A'), 'cabeza')).toBe(
      'A ya está liberado. Quien entre por aquí leerá memoria liberada, y lo que hubiera detrás se ha perdido.',
    );
    expect(explicacion(conLibre('A'), 'final')).toContain('Puede quedarse un nodo atrás');
    expect(explicacion(conLibre('B'), 'final')).toBe(
      'B ya está liberado. Quien entre por aquí leerá memoria liberada.',
    );
  });

  it('el final solo está en la cola, y el puntero publicado se llama de otra manera', () => {
    expect(examinar(empezar({ estructura: 'cola', inicial: [1] }), 'final')).toMatchObject({
      nombre: 'El final',
      ingles: 'tail',
      valor: 'B',
      explicacion: 'Puede quedarse un nodo atrás. Quien lo vea lo pone en su sitio.',
    });
    expect(examinar(lectura, 'cabeza')).toMatchObject({
      nombre: 'El puntero publicado',
      ingles: 'published pointer',
      explicacion: 'Los lectores llegan por aquí. Cambiarlo es un solo paso.',
    });
  });
});

describe('lo que espera para liberarse', () => {
  it('dice quién lo impide', () => {
    const estado = mover(lectura, 1, 1, 2, 2, 2);
    expect(examinar(lectura, 'retirados')).toMatchObject({ valor: 'Ninguno', cifras: [] });
    expect(examinar(estado, 'retirados')).toMatchObject({
      valor: 'A',
      cifras: [{ nombre: 'Quién impide liberar A', valor: 'El hilo 1' }],
    });
    expect(apunta(estado, 'retirados')).toEqual(['espera nodo-a']);
    expect(examinar(mover(estado, 1, 1), 'retirados')?.cifras?.[0]?.valor).toBe('Nadie');
  });

  it('cada manera de esperar tiene su porqué', () => {
    expect(explicacion(lectura, 'retirados')).toContain('la época ha avanzado dos veces');
    expect(explicacion(pila, 'retirados')).toContain('ningún hilo lo tenga anotado');
    expect(explicacion(empezar({ recuperacion: 'rcu' }), 'retirados')).toContain(
      'estaban dentro cuando se retiró',
    );
  });

  it('la época, los punteros de peligro y el cajón', () => {
    expect(examinar(lectura, 'epoca')).toMatchObject({ valor: '0', ingles: 'epoch', padre: null });
    expect(valor(pila, 'hilo-1/peligro')).toBe('Sin anotar');
    const anotado = mover(pila, 1, 1);
    expect(examinar(anotado, 'hilo-1/peligro')).toMatchObject({
      padre: 'hilo-1',
      nombre: 'Los punteros de peligro del hilo 1',
      ingles: 'hazard pointers',
      valor: 'A',
    });
    expect(apunta(anotado, 'hilo-1/peligro')).toEqual(['protege nodo-a']);
    // Lo anota cuando ya lo han sacado y liberado: no lo protege.
    const sacado = mover(mover(pila, 1), 2, 2, 2, 2, 2, 2);
    const tarde = mover(recoger(sacado)?.estado ?? sacado, 1);
    for (const id of ['hilo-1', 'hilo-1/peligro']) {
      expect(examinar(tarde, id)?.relaciones).toEqual([
        {
          tipo: 'protege',
          hacia: 'nodo-a',
          explicacion: 'Lo ha anotado tarde: ya estaba liberado. Se enterará al volver a mirar.',
        },
      ]);
    }
    expect(valor(pila, 'hilo-1/cajon')).toBe('Vacío');
    const retirado = mover(pila, 1, 1, 1, 1, 1, 1);
    const libre = recoger(retirado)?.estado ?? retirado;
    expect(examinar(libre, 'hilo-1/cajon')).toMatchObject({
      padre: 'hilo-1',
      nombre: 'El cajón del hilo 1',
      valor: 'A',
    });
    expect(apunta(libre, 'hilo-1/cajon')).toEqual(['posee nodo-a']);
  });
});

describe('la fila', () => {
  it('pone las operaciones de una en una, si se puede', () => {
    expect(valor(pila, 'fila')).toBe('Ninguna todavía');
    const sacado = mover(empezar({ hilos: [[meter(5), SACAR]] }), 1, 1, 1, 1, 1, 1);
    expect(examinar(sacado, 'fila')).toMatchObject({
      nombre: 'Las operaciones, de una en una',
      valor: '`meter(5)` del 1, `sacar()` del 1',
    });
    const mentira: Estado = {
      ...sacado,
      marcha: sacado.marcha.map((hilo) => ({
        ...hilo,
        historia: hilo.historia.map((una) => ({ ...una, resultado: null })),
      })),
    };
    expect(valor(mentira, 'fila')).toBe('No hay manera');
    expect(explicacion(mentira, 'fila')).toContain('la estructura se ha roto');
    const roto: Estado = { ...mentira, rotura: { hilo: 1, direccion: 'A' } };
    expect(valor(roto, 'fila')).toBe('Ya no se sabe');
  });

  it('no da por buena una pila que ha perdido un nodo, aunque lo devuelto se explique', () => {
    const inicio = empezar({
      recuperacion: 'inmediata',
      hilos: [[SACAR], [SACAR, meter(4)], [SACAR]],
      inicial: [1, 2, 3],
    });
    const listo = mover(inicio, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 2, 2);
    expect(valor(listo, 'fila')).toBe('`sacar()` del 2, `sacar()` del 3, `meter(4)` del 2');
    const enganado = mover(listo, 1);
    expect(valor(enganado, 'fila')).toBe('Lo devuelto cuadra, lo guardado no');
    expect(explicacion(enganado, 'fila')).toContain('aunque en lo devuelto todavía no se note');
    expect(explicacion(enganado, 'cabeza')).toContain('B ya está liberado');
  });

  it('tampoco si alguien ha leído un valor que nadie ha publicado todavía', () => {
    const inicio = empezar({
      estructura: 'publicado',
      recuperacion: 'inmediata',
      hilos: [[LEER], [publicar(2), publicar(3)]],
      inicial: [1],
    });
    // El 1 tiene la dirección de A. El 2 la libera, se la vuelven a dar para el 3, y el 1 lee ese 3.
    const leido = mover(inicio, 1, 2, 2, 2, 2, 1);
    expect(valor(leido, 'hilo-1/operacion-1')).toBe('Ha devuelto 3');
    expect(valor(leido, 'fila')).toBe('Lo devuelto cuadra, lo guardado no');
    expect(valor(mover(leido, 2, 2), 'fila')).toBe(
      '`publicar(2)` del 2, `publicar(3)` del 2, `leer()` del 1',
    );
  });
});
