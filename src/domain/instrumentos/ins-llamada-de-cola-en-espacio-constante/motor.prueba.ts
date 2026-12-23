import { describe, expect, it } from 'vitest';
import { CABEN, motor } from './motor.ts';
import type { Configuracion } from './motor.ts';

function historia(configuracion: Configuracion) {
  let estado = motor.iniciar(configuracion);
  const [textos, alturas]: [string[], number[]] = [[], [estado.pila.length]];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
    alturas.push(estado.pila.length);
  }
  return { estado, textos, alturas };
}

describe('con algo pendiente', () => {
  const { estado, textos, alturas } = historia({ programa: 'suma', n: 3, reutiliza: true });

  it('la pila crece hasta el final y luego se vacía sumando', () => {
    expect(alturas).toEqual([1, 2, 3, 4, 3, 2, 1, 0]);
    expect(estado.devuelto).toBe(6);
  });

  it('lo cuenta', () => {
    expect(textos).toEqual([
      '`(suma 3)` llama a `(suma 2)` y tendrá que sumarle 3 a lo que dé. En la pila hay 2 marcos.',
      '`(suma 2)` llama a `(suma 1)` y tendrá que sumarle 2 a lo que dé. En la pila hay 3 marcos.',
      '`(suma 1)` llama a `(suma 0)` y tendrá que sumarle 1 a lo que dé. En la pila hay 4 marcos.',
      '`(suma 0)` ya sabe la respuesta, `0`. La devuelve y su marco se va.',
      '`(suma 1)` recibe `0`, le suma 1 y devuelve `1`. Su marco se va.',
      '`(suma 2)` recibe `1`, le suma 2 y devuelve `3`. Su marco se va.',
      '`(suma 3)` recibe `3`, le suma 3 y devuelve `6`. Su marco se va.',
    ]);
  });

  it('con más de los que caben, se para', () => {
    const larga = historia({ programa: 'suma', n: CABEN, reutiliza: true });
    expect(larga.estado.fin).toBe('sin-sitio');
    expect(larga.textos.at(-1)).toBe(
      '`(suma 1)` necesita otro marco y ya hay 12, que son los que caben. El programa se para.',
    );
    expect(historia({ programa: 'suma', n: CABEN - 1, reutiliza: true }).estado.fin).toBe('bien');
  });
});

describe('las llamadas de cola', () => {
  it('reutilizando el marco no hay nunca más de uno', () => {
    const { estado, textos } = historia({ programa: 'suma-y-sigue', n: 30, reutiliza: true });
    expect([estado.maximo, estado.devuelto]).toEqual([1, 465]);
    expect(textos[0]).toBe(
      '`(suma-y-sigue 30 0)` llama a `(suma-y-sigue 29 30)` y no le queda nada por hacer. La llamada usa su mismo marco. En la pila hay un marco.',
    );
  });

  it('sin reutilizarlo, los que esperan devuelven lo que les llega', () => {
    const { estado, textos } = historia({ programa: 'suma-y-sigue', n: 2, reutiliza: false });
    expect([estado.maximo, estado.devuelto]).toEqual([3, 3]);
    expect(textos.slice(0, 1).concat(textos.slice(-2))).toEqual([
      '`(suma-y-sigue 2 0)` llama a `(suma-y-sigue 1 2)` y se queda esperando, aunque no le queda nada por hacer. En la pila hay 2 marcos.',
      '`(suma-y-sigue 1 2)` recibe `3` y lo devuelve sin tocarlo. Su marco se va.',
      '`(suma-y-sigue 2 0)` recibe `3` y lo devuelve sin tocarlo. Su marco se va.',
    ]);
  });

  it('también cuando son dos funciones que se turnan', () => {
    expect(historia({ programa: 'par-o-impar', n: 9, reutiliza: true }).estado).toMatchObject({
      devuelto: false,
      maximo: 1,
    });
    expect(historia({ programa: 'par-o-impar', n: 30, reutiliza: false }).estado.fin).toBe('sin-sitio');
  });
});

describe('lo que dice cada marco', () => {
  it('el que espera sin nada que hacer lo dice, y el que tiene una suma también', () => {
    const tras = (programa: Configuracion['programa']) => {
      const uno = motor.reducir(motor.iniciar({ programa, n: 4, reutiliza: false }), { tipo: 'sigue' });
      return motor.examinar(uno.estado, 'pila/marco-0')?.valor;
    };
    expect(tras('suma')).toBe('espera para sumar 4');
    expect(tras('suma-y-sigue')).toBe('espera, sin nada que hacer después');
  });
});
