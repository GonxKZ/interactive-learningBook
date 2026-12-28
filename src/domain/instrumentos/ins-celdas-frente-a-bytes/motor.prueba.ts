import { describe, expect, it } from 'vitest';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { byteDe, motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function historia(configuracion: Configuracion) {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos };
}

describe('sumar 1', () => {
  it('lleva al mismo sitio en B y en C con `short`, con números distintos', () => {
    const b = historia({ manera: 'b-palabra', desde: 0, cuantos: 3 }).estado;
    const c = historia({ manera: 'short', desde: 0, cuantos: 3 }).estado;
    expect([b.puntero, c.puntero]).toEqual([3, 6]);
    expect(byteDe(b)).toBe(byteDe(c));
    expect(b.leidos).toEqual(c.leidos);
  });

  it.each([
    ['char', 1],
    ['short', 2],
    ['int', 4],
    ['entrada', 16],
  ] as const)('en C con %s avanza %i', (manera, bytes) => {
    expect(historia({ manera, desde: 0, cuantos: 1 }).estado.puntero).toBe(bytes);
  });
});

describe('lo que se lee', () => {
  it('es el nombre, letra a letra, en los dos lenguajes', () => {
    const letras = ['«n»', '«o»', '«t»', '«a»', '«s»'];
    const b = historia({ manera: 'b-letra', desde: 2, cuantos: 5 }).estado;
    const c = historia({ manera: 'char', desde: 2, cuantos: 5 }).estado;
    expect(b.leidos).toEqual(letras);
    expect(c.leidos).toEqual(letras);
    expect([b.hechas.length, c.hechas.length]).toEqual([25, 10]);
  });

  it('con una estructura son las líneas del directorio', () => {
    expect(historia({ manera: 'entrada', desde: 0, cuantos: 2 }).estado.leidos).toEqual([
      'el 42, «notas»',
      'el 300, «borrador»',
    ]);
  });

  it('con `int` mezcla el número y dos letras', () => {
    // 42 + 'n' × 65536 + 'o' × 16777216
    expect(historia({ manera: 'int', desde: 0, cuantos: 1 }).estado.leidos).toEqual(['1869479978']);
  });

  it('se cuenta operación a operación', () => {
    expect(historia({ manera: 'b-letra', desde: 2, cuantos: 1 }).textos).toEqual([
      'La letra 0 está en la celda 1, porque en cada una caben dos.',
      'La celda 1 empieza en el byte 2. Hay que calcularlo para poder leer.',
      'En el byte 2 se lee la palabra 28526.',
      'De la palabra se toma la mitad baja, que es «n».',
      '`i` pasa de 0 a 1.',
    ]);
  });
});

describe('lo que suma sumar 1', () => {
  it.each([
    ['b-palabra', '1 celda'],
    ['b-letra', '1 letra'],
    ['char', '1 byte'],
    ['int', '4 bytes'],
  ] as const)('con %s es %s', (manera, valor) => {
    const estado = motor.iniciar({ manera, desde: 0, cuantos: 1 });
    expect(motor.examinar(estado, 'tipo')?.valor).toBe(valor);
  });

  it('en B, letra a letra, se lo suma a `i`, y el puntero no se mueve', () => {
    const { estado } = historia({ manera: 'b-letra', desde: 2, cuantos: 3 });
    expect([estado.puntero, estado.letra]).toEqual([1, 3]);
    expect(motor.examinar(estado, 'tipo')?.explicacion).toContain('`p` no se mueve');
  });
});

describe('el puntero y la dirección que usa la máquina', () => {
  const unen = (configuracion: Configuracion, pasos: number): readonly (readonly [string, IdPieza])[] => {
    let estado = motor.iniciar(configuracion);
    for (let i = 0; i < pasos; i++) estado = motor.reducir(estado, { tipo: 'sigue' }).estado;
    return ['puntero', 'direccion'].flatMap(
      (id) => motor.examinar(estado, id)?.relaciones.map(({ tipo, hacia }) => [tipo, hacia] as const) ?? [],
    );
  };

  it('en B hay que transformar uno en otra, y hasta entonces no se sabe qué byte leer', () => {
    const configuracion: Configuracion = { manera: 'b-palabra', desde: 4, cuantos: 1 };
    expect(unen(configuracion, 0)).toEqual([
      ['apunta', 'memoria/4'],
      ['transforma', 'direccion'],
    ]);
    expect(unen(configuracion, 1)).toEqual([
      ['apunta', 'memoria/4'],
      ['transforma', 'direccion'],
      ['apunta', 'memoria/4'],
    ]);
  });

  it('en C son el mismo número', () => {
    expect(unen({ manera: 'short', desde: 4, cuantos: 1 }, 0)).toEqual([
      ['apunta', 'memoria/4'],
      ['equivale', 'direccion'],
      ['apunta', 'memoria/4'],
    ]);
  });

  it('si se ha pasado del último byte, no apunta a ninguno', () => {
    expect(unen({ manera: 'entrada', desde: 16, cuantos: 1 }, 2)).toEqual([['equivale', 'direccion']]);
  });
});

it('se empieza donde cada tipo puede empezar, y sin salirse', () => {
  expect(motor.iniciar({ manera: 'b-palabra', desde: 3, cuantos: 99 })).toMatchObject({
    desde: 2,
    cuantos: 15,
  });
  expect(motor.iniciar({ manera: 'int', desde: 7, cuantos: 99 })).toMatchObject({ desde: 4, cuantos: 7 });
  expect(motor.iniciar({ manera: 'char', desde: 99, cuantos: 0 })).toMatchObject({ desde: 16, cuantos: 1 });
});
