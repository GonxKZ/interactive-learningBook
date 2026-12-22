import { describe, expect, it } from 'vitest';
import { mesaDeLosBytes } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';
import { escribir } from './representacion.ts';

const { motor, escenarios } = mesaDeLosBytes;

const empezar = (id: string): Estado => {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return motor.iniciar(escena.configuracion);
};

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

const acabar = (estado: Estado): Estado => {
  const accion = motor.siguiente(estado);
  return accion === null ? estado : acabar(motor.reducir(estado, accion).estado);
};

const contar = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

const valorDe = (estado: Estado, pieza: string): string | undefined => motor.examinar(estado, pieza)?.valor;

describe('memcmp, pareja a pareja', () => {
  it('con los dos ceros mira las ocho y la última es distinta', () => {
    const final = acabar(empezar('dos-ceros'));
    expect(final.mirados).toBe(8);
    expect(valorDe(final, 'memcmp')).toBe('menor que 0');
    expect(valorDe(final, 'igual')).toBe('1');
  });

  it('con un NaN y su copia no encuentra diferencias, y == da 0', () => {
    const final = acabar(empezar('nan-y-su-copia'));
    expect(valorDe(final, 'memcmp')).toBe('0');
    expect(valorDe(final, 'igual')).toBe('0');
  });

  it('se para en la primera pareja distinta', () => {
    const final = acabar(empezar('relleno'));
    expect(final.mirados).toBe(2);
    expect(motor.siguiente(final)).toBeNull();
  });

  it('para memcmp, en esta máquina 1 es mayor que 256', () => {
    const final = acabar(empezar('cual-es-mayor'));
    expect(valorDe(final, 'a')).toBe('1');
    expect(valorDe(final, 'b')).toBe('256');
    expect(valorDe(final, 'memcmp')).toBe('mayor que 0');
  });

  it('mientras no acaba, no contesta', () => {
    const mitad = hacer(empezar('dos-ceros'), { tipo: 'comparar' });
    expect(valorDe(mitad, 'memcmp')).toBe('ha mirado 1 de 8');
  });

  it('cuenta lo que ve en cada pareja', () => {
    const inicio = empezar('relleno');
    expect(contar(inicio, { tipo: 'comparar' })).toEqual([
      'El primer byte vale `72` en los dos. Hay que seguir.',
    ]);
    expect(contar(hacer(inicio, { tipo: 'comparar' }), { tipo: 'comparar' })).toEqual([
      'El segundo byte vale `00` en `a` y `aa` en `b`. `memcmp` ha terminado, y devuelve un número menor que 0.',
    ]);
  });

  it('al llegar al final sin diferencias, devuelve 0', () => {
    const casi = { ...empezar('nan-y-su-copia'), mirados: 7 };
    expect(contar(casi, { tipo: 'comparar' })).toEqual([
      'El octavo byte vale `7f` en los dos. No quedan más, y `memcmp` devuelve 0.',
    ]);
  });

  it('cuando ha acabado, seguir no cambia nada y lo dice', () => {
    const final = acabar(empezar('dos-ceros'));
    const { estado, sucesos } = motor.reducir(final, { tipo: 'comparar' });
    expect(estado).toBe(final);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      '`memcmp` ya ha terminado. Cambia un bit para que vuelva a empezar.',
    ]);
  });
});

describe('cambiar un bit', () => {
  it('cambia el valor y memcmp empieza de nuevo', () => {
    const antes = hacer(empezar('dos-ceros'), { tipo: 'comparar' });
    const signo: Accion = { tipo: 'cambiar-bit', objeto: 'a', byte: 7, bit: 7 };
    expect(motor.describir(signo, antes)).toBe('Cambiar el bit del signo de `a`');
    expect(contar(antes, signo)).toEqual(['El bit del signo de `a` pasa a 1. `a` valía 0 y ahora vale −0.']);
    const despues = hacer(antes, signo);
    expect(despues.mirados).toBe(0);
    expect(despues.a).toEqual(escribir('double', [-0]));
    expect(despues.b).toEqual(antes.b);
  });

  it('dice si el bit es de relleno', () => {
    expect(contar(empezar('relleno'), { tipo: 'cambiar-bit', objeto: 'b', byte: 1, bit: 0 })).toEqual([
      'Un bit de relleno de `b` pasa a 1. `b` sigue valiendo color r, x 7.',
    ]);
  });

  it('no hace nada fuera del objeto', () => {
    const estado = empezar('un-bool-raro');
    const fuera: Accion = { tipo: 'cambiar-bit', objeto: 'a', byte: 1, bit: 0 };
    expect(motor.reducir(estado, fuera).estado).toBe(estado);
    expect(contar(estado, fuera)).toEqual(['El objeto solo tiene 1 byte.']);
    expect(motor.reducir(estado, { ...fuera, byte: 0, bit: 9 }).estado).toBe(estado);
    expect(contar(estado, { ...fuera, byte: 0, bit: 9 })).toEqual(['Los bits de un byte van del 0 al 7.']);
  });
});

describe('cambiar de tipo', () => {
  it('conserva los bytes y cambia lo que significan', () => {
    const antes = empezar('otro-tipo');
    const accion: Accion = { tipo: 'leer-como', como: 'float' };
    expect(valorDe(antes, 'a')).toBe('1\u202f634\u202f361\u202f699');
    const despues = hacer(antes, accion);
    expect(despues.a).toBe(antes.a);
    expect(valorDe(despues, 'a')).toBe('2,7022222 × 10²⁰');
    expect(motor.describir(accion, antes)).toBe('Leer los mismos bytes como `float`');
    expect(contar(antes, accion)).toEqual([
      'Los bytes son los mismos y ahora se leen como `float`. `a` vale 2,7022222 × 10²⁰ y `b`, 2,7022224 × 10²⁰.',
    ]);
  });

  it('al mismo tipo no cambia nada', () => {
    const estado = empezar('otro-tipo');
    expect(motor.reducir(estado, { tipo: 'leer-como', como: 'int' }).estado).toBe(estado);
    expect(contar(estado, { tipo: 'leer-como', como: 'int' })).toEqual(['Ya se estaban leyendo como `int`.']);
  });
});

describe('lo que se puede examinar', () => {
  it('un objeto se compone de sus bytes, y un byte de sus bits', () => {
    const estado = empezar('relleno');
    expect(motor.examinar(estado, 'a')?.partes).toEqual([0, 1, 2, 3, 4, 5, 6, 7].map((byte) => `a/${byte}`));
    expect(motor.examinar(estado, 'b/1')).toMatchObject({
      padre: 'b',
      valor: 'aa',
      nombre: 'Segundo byte de `b`',
      explicacion: 'Es relleno. No cambia lo que vale `b`.',
    });
    expect(motor.examinar(estado, 'b/1')?.partes).toHaveLength(8);
    expect(motor.examinar(estado, 'b/4/0')).toMatchObject({ padre: 'b/4', valor: '1' });
    expect(motor.examinar(empezar('un-bool-raro'), 'a')?.partes).toEqual(['a/0']);
  });

  it.each(['c', 'a/8', 'a/0/8', 'a/x', 'a/0/0/0', ''])('«%s» no existe', (id) => {
    expect(motor.examinar(empezar('dos-ceros'), id)).toBeNull();
  });

  it('memcmp señala la pareja que va a mirar y == dice cuántas maneras hay', () => {
    const estado = hacer(empezar('dos-ceros'), { tipo: 'comparar' });
    expect(motor.examinar(estado, 'memcmp')?.relaciones.map(({ hacia }) => hacia)).toEqual(['a/1', 'b/1']);
    expect(motor.examinar(acabar(estado), 'memcmp')?.relaciones.map(({ hacia }) => hacia)).toEqual([
      'a/7',
      'b/7',
    ]);
    expect(motor.examinar(estado, 'a')?.cifras?.map(({ valor }) => valor)).toEqual(['8 bytes', '2']);
  });

  it('un bool con un 2 no tiene valor, y == no tiene respuesta', () => {
    const estado = empezar('un-bool-raro');
    expect(valorDe(estado, 'b')).toBe('ningún valor');
    expect(valorDe(estado, 'igual')).toBe('sin respuesta');
  });
});

describe('las predicciones', () => {
  const respuesta = (id: string): string | undefined => {
    const escena = escenarios.find((una) => una.id === id);
    const prediccion = escena?.prediccion;
    if (escena === undefined || prediccion?.segun !== 'esta-historia') return undefined;
    const final = { estado: acabar(motor.iniciar(escena.configuracion)), terminada: true };
    return prediccion.opciones[prediccion.correcta([final])];
  };

  it.each([
    ['dos-ceros', 'Iguales para `==` y distintos para `memcmp`'],
    ['nan-y-su-copia', 'Distintos para `==` e iguales para `memcmp`'],
    ['relleno', 'Iguales para `==` y distintos para `memcmp`'],
    ['cual-es-mayor', 'Que es mayor `a`, el 1'],
  ])('%s: %s', (escena, esperada) => {
    expect(respuesta(escena)).toBe(esperada);
  });
});
