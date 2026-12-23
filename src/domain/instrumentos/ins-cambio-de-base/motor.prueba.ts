import { describe, expect, it } from 'vitest';
import type { AccionDeBase, ConfiguracionDeBase, EstadoDeBase } from './estado.ts';
import { motor } from './motor.ts';

const configuracion = (cambios: Partial<ConfiguracionDeBase> = {}): ConfiguracionDeBase => ({
  anchura: 8,
  patron: 77,
  conSigno: false,
  metodo: 'restos',
  ...cambios,
});

const partida = (cambios: Partial<ConfiguracionDeBase> = {}): EstadoDeBase =>
  motor.iniciar(configuracion(cambios));

/** Sigue al piloto hasta el final. */
function hastaElFinal(estado: EstadoDeBase): EstadoDeBase {
  const accion = motor.siguiente(estado);
  return accion === null ? estado : hastaElFinal(motor.reducir(estado, accion).estado);
}

function tras(estado: EstadoDeBase, ...acciones: readonly AccionDeBase[]): EstadoDeBase {
  return acciones.reduce((anterior, accion) => motor.reducir(anterior, accion).estado, estado);
}

function loQueSeCuenta(estado: EstadoDeBase, accion: AccionDeBase): string {
  return motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
}

const AVANZAR: AccionDeBase = { tipo: 'avanzar' };

describe('sacar las cifras dividiendo entre dos', () => {
  it('77 da los restos 1, 0, 1, 1, 0, 0 y 1, de la derecha a la izquierda', () => {
    const { filas } = hastaElFinal(partida());
    expect(filas.map(({ cifra }) => cifra)).toEqual([1, 0, 1, 1, 0, 0, 1]);
    expect(filas.map(({ queda }) => queda)).toEqual([38, 19, 9, 4, 2, 1, 0]);
    expect(filas.map(({ lugar }) => lugar)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('el cero también tiene una cifra', () => {
    expect(hastaElFinal(partida({ patron: 0 })).filas).toEqual([{ lugar: 0, entra: 0, cifra: 0, queda: 0 }]);
  });

  it('cuenta cada división', () => {
    expect(loQueSeCuenta(partida(), AVANZAR)).toBe(
      '77 entre 2 da 38 y sobra 1, que es la cifra del lugar 0.',
    );
  });
});

describe('cambiar los bits de cuatro en cuatro', () => {
  const huella = { anchura: 32, patron: 0x3bd5f, metodo: 'grupos' } as const;

  it('cada grupo da una cifra, empezando por la derecha', () => {
    const { filas } = hastaElFinal(partida(huella));
    expect(filas.map(({ cifra }) => cifra)).toEqual([0xf, 5, 0xd, 0xb, 3, 0, 0, 0]);
  });

  it('cuenta qué bits son y qué cifra sale', () => {
    expect(loQueSeCuenta(partida(huella), AVANZAR)).toBe(
      'Los bits 1111 valen 15 y se escriben con la cifra f, la del lugar 0.',
    );
    expect(loQueSeCuenta(tras(partida(huella), AVANZAR), AVANZAR)).toBe(
      'Los bits 0101 valen 5 y se escriben con la cifra 5, la del lugar 1.',
    );
  });
});

describe('sumar los pesos', () => {
  const byte = { patron: 0xfb, metodo: 'pesos' } as const;

  it('sin signo, todos los bits pesan en positivo', () => {
    expect(hastaElFinal(partida(byte)).filas.map(({ queda }) => queda)).toEqual([
      128, 192, 224, 240, 248, 248, 250, 251,
    ]);
  });

  it('con signo, el de la izquierda pesa en negativo', () => {
    const { filas } = hastaElFinal(partida({ ...byte, conSigno: true }));
    expect(filas.map(({ queda }) => queda)).toEqual([-128, -64, -32, -16, -8, -8, -6, -5]);
    expect(filas.map(({ lugar }) => lugar)).toEqual([7, 6, 5, 4, 3, 2, 1, 0]);
  });

  it('cuenta lo que pesa cada bit y los que no suman', () => {
    const conSigno = partida({ ...byte, conSigno: true });
    expect(loQueSeCuenta(conSigno, AVANZAR)).toBe(
      'El bit del lugar 7 está a 1 y pesa −128. La suma va por −128.',
    );
    const delante = tras(conSigno, AVANZAR, AVANZAR, AVANZAR, AVANZAR, AVANZAR);
    expect(loQueSeCuenta(delante, AVANZAR)).toBe('El bit del lugar 2 está a 0 y no suma nada.');
  });
});

describe('lo que puede tocar el lector', () => {
  it('cambiar un bit cambia el número y rehace la cuenta hasta donde iba', () => {
    const estado = tras(partida(), AVANZAR, AVANZAR, { tipo: 'cambiar-bit', lugar: 1 });
    expect(estado).toEqual(tras(partida({ patron: 79 }), AVANZAR, AVANZAR));
    expect(loQueSeCuenta(partida(), { tipo: 'cambiar-bit', lugar: 1 })).toBe(
      'El bit del lugar 1 pasa a 1. El número es ahora 79.',
    );
    expect(loQueSeCuenta(partida(), { tipo: 'cambiar-bit', lugar: 0 })).toBe(
      'El bit del lugar 0 pasa a 0. El número es ahora 76.',
    );
  });

  it('si la cuenta había acabado, acaba también con el número nuevo, tenga los pasos que tenga', () => {
    const acabada = hastaElFinal(partida());
    const conUnoMas = tras(acabada, { tipo: 'cambiar-bit', lugar: 7 });
    expect(conUnoMas).toEqual(hastaElFinal(partida({ patron: 205 })));
    expect(conUnoMas.filas).toHaveLength(8);
    expect(tras(acabada, { tipo: 'escribir', numero: 3 }).filas).toHaveLength(2);
    expect(tras(partida(), { tipo: 'cambiar-bit', lugar: 0 }).filas).toEqual([]);
  });

  it('un bit que no existe se rechaza y no toca nada', () => {
    for (const lugar of [8, -1, 1.5]) {
      const antes = tras(partida(), AVANZAR);
      expect(motor.reducir(antes, { tipo: 'cambiar-bit', lugar }).estado).toBe(antes);
    }
    expect(loQueSeCuenta(partida(), { tipo: 'cambiar-bit', lugar: 8 })).toBe(
      'Con 8 bits, los lugares van del 0 al 7.',
    );
  });

  it('se puede escribir un número negativo, y entonces se lee con signo', () => {
    const estado = tras(partida(), { tipo: 'escribir', numero: -5 });
    expect(estado).toMatchObject({ patron: 0xfb, conSigno: true, filas: [] });
    expect(loQueSeCuenta(partida(), { tipo: 'escribir', numero: -5 })).toBe('Los bits de −5 son 1111 1011.');
  });

  it('y uno que solo cabe sin signo se lee sin signo', () => {
    expect(tras(partida({ conSigno: true }), { tipo: 'escribir', numero: 200 })).toMatchObject({
      patron: 200,
      conSigno: false,
    });
    expect(tras(partida({ conSigno: true }), { tipo: 'escribir', numero: 100 })).toMatchObject({
      patron: 100,
      conSigno: true,
    });
  });

  it('un número que no cabe se rechaza y dice qué cabe', () => {
    const antes = partida();
    expect(motor.reducir(antes, { tipo: 'escribir', numero: 256 }).estado).toBe(antes);
    expect(loQueSeCuenta(antes, { tipo: 'escribir', numero: 256 })).toBe(
      'Con 8 bits caben los números de 0 a 255 y, si llevan signo, de −128 a 127.',
    );
  });

  it('cambiar la lectura no toca los bits', () => {
    const byte = { patron: 0xfb, metodo: 'pesos' } as const;
    const estado = tras(partida(byte), AVANZAR, { tipo: 'leer', conSigno: true });
    expect(estado).toEqual(tras(partida({ ...byte, conSigno: true }), AVANZAR));
    expect(estado.filas.at(-1)?.queda).toBe(-128);
    expect(loQueSeCuenta(partida({ patron: 0xfb }), { tipo: 'leer', conSigno: true })).toBe(
      'Los bits no cambian. Leídos con signo valen −5.',
    );
    expect(loQueSeCuenta(partida({ patron: 0xfb, conSigno: true }), { tipo: 'leer', conSigno: false })).toBe(
      'Los bits no cambian. Leídos sin signo valen 251.',
    );
  });

  it('ensanchar conserva el número y estrechar tira bits', () => {
    const negativo = partida({ patron: 0xfb, conSigno: true });
    expect(tras(negativo, { tipo: 'anchura', anchura: 16 })).toMatchObject({ patron: 0xfffb, anchura: 16 });
    expect(loQueSeCuenta(negativo, { tipo: 'anchura', anchura: 16 })).toBe('Con 16 bits, el número es −5.');
    expect(tras(negativo, { tipo: 'anchura', anchura: 4 })).toMatchObject({ patron: 0xb, anchura: 4 });
  });

  it('cambiar de método vuelve a empezar', () => {
    expect(tras(partida(), AVANZAR, { tipo: 'usar', metodo: 'pesos' })).toMatchObject({
      metodo: 'pesos',
      filas: [],
    });
    expect(
      (['restos', 'grupos', 'pesos'] as const).map((metodo) =>
        loQueSeCuenta(partida({ metodo: 'pesos' }), { tipo: 'usar', metodo }),
      ),
    ).toEqual([
      'Ahora se saca cada cifra dividiendo entre 2.',
      'Ahora se cambia cada grupo de cuatro bits por una cifra.',
      'La cuenta vuelve a empezar.',
    ]);
  });

  it('pedir lo que ya hay no cambia el estado', () => {
    const antes = partida();
    for (const accion of [
      { tipo: 'leer', conSigno: false },
      { tipo: 'anchura', anchura: 8 },
      { tipo: 'usar', metodo: 'restos' },
      { tipo: 'escribir', numero: 77 },
    ] satisfies readonly AccionDeBase[]) {
      expect(motor.reducir(antes, accion).estado).toEqual(antes);
      expect(motor.reducir(antes, accion).sucesos).toHaveLength(1);
    }
  });

  it('avanzar cuando la cuenta ha terminado no hace nada, y dice el resultado', () => {
    const final = hastaElFinal(partida());
    expect(motor.reducir(final, AVANZAR).estado).toBe(final);
    expect(loQueSeCuenta(final, AVANZAR)).toBe('La cuenta ha terminado. 77 se escribe 0100 1101.');
    const enHex = hastaElFinal(partida({ metodo: 'grupos' }));
    expect(loQueSeCuenta(enHex, AVANZAR)).toBe('La cuenta ha terminado. 0100 1101 se escribe 0x4d.');
    const sumado = hastaElFinal(partida({ metodo: 'pesos', patron: 0xfb, conSigno: true }));
    expect(loQueSeCuenta(sumado, AVANZAR)).toBe('La cuenta ha terminado. 1111 1011 vale −5.');
  });
});

describe('describir una acción antes de hacerla', () => {
  it('dice qué va a pasar, sin punto final', () => {
    const casos: readonly (readonly [EstadoDeBase, AccionDeBase, string])[] = [
      [partida(), AVANZAR, 'Divide 77 entre 2'],
      [tras(partida(), AVANZAR), AVANZAR, 'Divide 38 entre 2'],
      [partida({ metodo: 'grupos' }), AVANZAR, 'Cambia los bits 1101 por una cifra'],
      [partida({ metodo: 'pesos' }), AVANZAR, 'Mira el bit del lugar 7'],
      [hastaElFinal(partida()), AVANZAR, 'Sigue, aunque la cuenta ha terminado'],
      [partida(), { tipo: 'cambiar-bit', lugar: 3 }, 'Cambia el bit del lugar 3'],
      [partida(), { tipo: 'escribir', numero: -5 }, 'Escribe −5'],
      [partida(), { tipo: 'leer', conSigno: true }, 'Lee los bits con signo'],
      [partida(), { tipo: 'leer', conSigno: false }, 'Lee los bits sin signo'],
      [partida(), { tipo: 'anchura', anchura: 16 }, 'Pasa a 16 bits'],
      [partida(), { tipo: 'usar', metodo: 'restos' }, 'Divide entre 2 una y otra vez'],
      [partida(), { tipo: 'usar', metodo: 'grupos' }, 'Junta los bits de cuatro en cuatro'],
      [partida(), { tipo: 'usar', metodo: 'pesos' }, 'Suma lo que pesa cada bit'],
    ];
    for (const [estado, accion, esperado] of casos) expect(motor.describir(accion, estado)).toBe(esperado);
  });
});

describe('las piezas', () => {
  it('hay cuatro de primer nivel', () => {
    expect(motor.piezas(partida())).toEqual(['patron', 'lecturas', 'hexadecimal', 'cuenta']);
    expect(motor.examinar(partida(), 'otra')).toBeNull();
    expect(motor.examinar(partida(), 'patron/bit-8')).toBeNull();
    expect(motor.examinar(partida(), 'patron/bit-01')).toBeNull();
    expect(motor.examinar(partida(), 'hexadecimal/cifra-2')).toBeNull();
    expect(motor.examinar(partida(), 'cuenta/paso-1')).toBeNull();
  });

  it('el patrón se compone de sus bits, de izquierda a derecha', () => {
    const patron = motor.examinar(hastaElFinal(partida()), 'patron');
    expect(patron?.valor).toBe('0100 1101');
    expect(patron?.partes[0]).toBe('patron/bit-7');
    expect(patron?.partes).toHaveLength(8);
  });

  it('dividiendo entre dos, no se dice ningún bit antes de que salga', () => {
    const dos = tras(partida(), AVANZAR, AVANZAR);
    expect(motor.examinar(partida(), 'patron')?.valor).toBe('···· ····');
    expect(motor.examinar(dos, 'patron')?.valor).toBe('···· ··01');
    expect(motor.examinar(dos, 'patron/bit-1')?.valor).toBe('0');
    expect(motor.examinar(dos, 'patron/bit-2')).toMatchObject({
      valor: '·',
      explicacion: 'Está en el lugar 2 y pesa 4. Todavía no ha salido.',
    });
    // Al llegar a cero, lo que queda a la izquierda son ceros.
    expect(motor.examinar(hastaElFinal(partida()), 'patron/bit-7')?.valor).toBe('0');
  });

  it('una cifra hexadecimal sale cuando están sus cuatro bits o cuando le toca', () => {
    const [tres, cuatro] = [3, 4].map((pasos) =>
      tras(partida(), ...Array.from({ length: pasos }, () => AVANZAR)),
    );
    expect(tres && motor.examinar(tres, 'hexadecimal')?.valor).toBe('0x··');
    expect(cuatro && motor.examinar(cuatro, 'hexadecimal')?.valor).toBe('0x·d');
    const grupos = tras(partida({ metodo: 'grupos' }), AVANZAR);
    expect(motor.examinar(grupos, 'patron')?.valor).toBe('0100 1101');
    expect(motor.examinar(grupos, 'hexadecimal')?.valor).toBe('0x·d');
    expect(motor.examinar(grupos, 'hexadecimal/cifra-1')).toMatchObject({
      valor: '·',
      explicacion: 'Saldrá de los bits 7 a 4.',
    });
    expect(motor.examinar(partida({ metodo: 'pesos' }), 'hexadecimal')?.valor).toBe('0x4d');
  });

  it('sumando pesos, el número no se dice hasta el final', () => {
    const byte = partida({ metodo: 'pesos', patron: 0xfb, conSigno: true });
    for (const id of ['lecturas', 'lecturas/sin-signo', 'lecturas/con-signo']) {
      expect(motor.examinar(byte, id)?.valor).toBe('Aún no se sabe');
      expect(motor.examinar(hastaElFinal(byte), id)?.valor).toMatch(/\d$/u);
    }
  });

  it('cada bit sabe su lugar, su peso y la cifra hexadecimal a la que va', () => {
    expect(motor.examinar(hastaElFinal(partida()), 'patron/bit-3')).toMatchObject({
      padre: 'patron',
      nombre: 'Bit 3',
      valor: '1',
      explicacion: 'Está en el lugar 3 y pesa 8. Está a 1, así que cuenta.',
      cifras: [{ nombre: 'peso', valor: '8', categoria: 'norma' }],
      relaciones: [{ tipo: 'alimenta', hacia: 'hexadecimal/cifra-0' }],
    });
    expect(motor.examinar(hastaElFinal(partida()), 'patron/bit-4')).toMatchObject({
      valor: '0',
      explicacion: 'Está en el lugar 4 y pesa 16. Está a 0, así que no suma nada.',
      relaciones: [{ hacia: 'hexadecimal/cifra-1' }],
    });
  });

  it('el de la izquierda pesa en negativo solo si se lee con signo', () => {
    const byte = { patron: 0xfb, metodo: 'pesos' } as const;
    expect(motor.examinar(partida({ ...byte, conSigno: true }), 'patron/bit-7')?.explicacion).toBe(
      'Está en el lugar 7 y pesa −128, en negativo porque es el primero de un número con signo. Está a 1, así que cuenta.',
    );
    expect(motor.examinar(partida(byte), 'patron/bit-7')?.explicacion).toBe(
      'Está en el lugar 7 y pesa 128. Está a 1, así que cuenta.',
    );
  });

  it('las dos lecturas están siempre a la vista, y una es la que se usa', () => {
    const estado = partida({ patron: 0xfb, conSigno: true });
    expect(motor.examinar(estado, 'lecturas')).toMatchObject({
      valor: '−5',
      partes: ['lecturas/sin-signo', 'lecturas/con-signo'],
    });
    expect(motor.examinar(estado, 'lecturas/sin-signo')?.valor).toBe('251');
    expect(motor.examinar(estado, 'lecturas/con-signo')?.valor).toBe('−5');
    expect(motor.examinar(partida({ patron: 0xfb }), 'lecturas')?.valor).toBe('251');
  });

  it('una cifra hexadecimal son cuatro bits', () => {
    expect(motor.examinar(hastaElFinal(partida()), 'hexadecimal')).toMatchObject({
      valor: '0x4d',
      partes: ['hexadecimal/cifra-1', 'hexadecimal/cifra-0'],
    });
    expect(motor.examinar(hastaElFinal(partida()), 'hexadecimal/cifra-0')).toMatchObject({
      nombre: 'Cifra hexadecimal 0',
      valor: 'd',
      explicacion: 'Son los bits 1101, que valen 13.',
    });
  });

  it('la cuenta crece con cada paso', () => {
    const estado = tras(partida(), AVANZAR, AVANZAR);
    expect(motor.examinar(partida(), 'cuenta')).toMatchObject({ valor: 'Sin empezar', partes: [] });
    expect(motor.examinar(estado, 'cuenta')).toMatchObject({
      valor: 'Quedan 19',
      partes: ['cuenta/paso-0', 'cuenta/paso-1'],
    });
    expect(motor.examinar(estado, 'cuenta/paso-1')).toMatchObject({
      padre: 'cuenta',
      nombre: 'Paso 2',
      valor: '38 = 2 · 19 + 0',
      explicacion: '38 entre 2 da 19 y sobra 0, que es la cifra del lugar 1.',
      relaciones: [{ tipo: 'alimenta', hacia: 'patron/bit-1' }],
    });
    const grupos = tras(partida({ metodo: 'grupos' }), AVANZAR);
    expect(motor.examinar(grupos, 'cuenta')?.valor).toBe('1 de 2 cifras');
    expect(motor.examinar(grupos, 'cuenta/paso-0')).toMatchObject({
      valor: '1101 → d',
      relaciones: [{ hacia: 'hexadecimal/cifra-0' }],
    });
    const pesos = tras(partida({ metodo: 'pesos', patron: 0xfb, conSigno: true }), AVANZAR, AVANZAR);
    expect(motor.examinar(pesos, 'cuenta')?.valor).toBe('La suma va por −64');
    expect(motor.examinar(pesos, 'cuenta/paso-1')).toMatchObject({
      valor: '−128 + 64 = −64',
      relaciones: [{ hacia: 'lecturas/con-signo' }],
    });
    const sinSigno = tras(partida({ metodo: 'pesos' }), AVANZAR);
    expect(motor.examinar(sinSigno, 'cuenta/paso-0')).toMatchObject({
      valor: '0 + 0 = 0',
      relaciones: [{ hacia: 'lecturas/sin-signo' }],
    });
  });
});

describe('los invariantes', () => {
  const cumplidos = (estado: EstadoDeBase): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) => seCumple(estado));

  it('se cumplen durante toda la cuenta', () => {
    for (const metodo of ['restos', 'grupos', 'pesos'] as const) {
      let estado = partida({ metodo, patron: 0xb7, conSigno: true });
      expect(cumplidos(estado)).toEqual([true, true]);
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        estado = motor.reducir(estado, accion).estado;
        expect(cumplidos(estado)).toEqual([true, true]);
      }
    }
  });

  it('notan un estado estropeado', () => {
    const estado = tras(partida(), AVANZAR);
    expect(cumplidos({ ...estado, patron: 256 })[0]).toBe(false);
    expect(cumplidos({ ...estado, patron: -1 })[0]).toBe(false);
    expect(cumplidos({ ...estado, patron: 78 })[1]).toBe(false);
    const pesos = tras(partida({ metodo: 'pesos' }), AVANZAR, AVANZAR);
    expect(cumplidos({ ...pesos, patron: 13 })[1]).toBe(false);
  });
});
