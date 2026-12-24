import { describe, expect, it } from 'vitest';
import { cifrasDelMedio } from './piezas.ts';
import { mesaDelPuntoFijo } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function acabar(configuracion: Configuracion) {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos };
}

const POR: Configuracion = { operacion: 'producto', a: '1,5', b: '2,25', ancho: 64 };
const ENTRE: Configuracion = { operacion: 'division', a: '1', b: '3', ancho: 64 };

const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('multiplicar', () => {
  it('lleva la coma al bit 32 y la devuelve al 16', () => {
    expect(acabar(POR)).toMatchObject({
      estado: { resultado: 221_184, coma: 16, caidos: 0 },
      textos: [
        '98 304 × 147 456 son 14 495 514 624. Cada factor lleva 16 bits de fracción, y el producto, 32.',
        'Se corre 16 lugares a la derecha y la coma vuelve a su sitio. Los que se caen eran ceros.',
        'Cabe en 32 bits y se guarda tal cual. Sale 3,375.',
      ],
    });
  });

  it('con 32 bits en medio se pierde la parte entera', () => {
    expect(valor(acabar({ ...POR, ancho: 32 }).estado, 'resultado')).toBe('0,375, guardado como 24 576');
  });

  it('una décima no cae en ningún paso, y cien veces se nota cien veces más', () => {
    const { estado } = acabar({ ...POR, a: '0,1', b: '100' });
    expect(estado.guardados).toEqual([6553, 6_553_600]);
    expect(valor(estado, 'error')).toBe('faltan 60 pasos');
  });

  it('lo que se cae de un producto pequeño se cuenta en partes de un paso', () => {
    const { estado } = acabar({ ...POR, a: '-0,1', b: '0,3' });
    expect([estado.caidos, estado.resultado]).toEqual([11_796, -1966]);
    expect(valor(estado, 'caidos')).toBe('0,179… pasos');
  });

  it('si no cabe, se queda con los 32 bits de abajo', () => {
    // Es la cuenta que sale en `fuera.c`.
    expect(valor(acabar({ ...POR, a: '200', b: '200' }).estado, 'resultado')).toMatch(/^−25\u202F536, /u);
  });
});

describe('dividir', () => {
  it('corre primero y divide después', () => {
    const { estado, textos } = acabar(ENTRE);
    expect(estado.dados).toEqual(['corre', 'opera', 'recorta']);
    expect(estado.resultado).toBe(21_845);
    expect(textos[1]).toBe(
      '4 294 967 296 ÷ 196 608 son 21 845. Lo que sobra se tira, y la coma queda en su sitio.',
    );
  });

  it('si el resultado va cortado, los puntos suspensivos ya cierran la frase', () => {
    expect(acabar(ENTRE).textos.at(-1)).toBe('Cabe en 32 bits y se guarda tal cual. Sale 0,33332824…');
    const cien = mesaDelPuntoFijo.escenarios.find(({ id }) => id === 'cien-decimas');
    if (cien?.prediccion?.segun !== 'esta-historia')
      throw new Error('La pregunta de las cien décimas no está');
    const { estado } = acabar(cien.configuracion);
    expect(cien.prediccion.explicacion([{ estado, terminada: true }])).toMatch(
      /^9,9990844… Al guardar 0,1 /u,
    );
  });

  it('entre algo que se guarda como 0 mata el programa', () => {
    const { estado, textos } = acabar({ ...ENTRE, a: '100', b: '0,00001' });
    expect(estado).toMatchObject({ muerto: true, resultado: null });
    expect(textos.at(-1)).toBe(
      'El divisor se ha guardado como 0. El procesador no puede dividir y el programa muere.',
    );
    expect(motor.reducir(estado, { tipo: 'sigue' }).estado).toBe(estado);
  });
});

it('sumar no mueve la coma ni tira ningún bit', () => {
  const { estado } = acabar({ operacion: 'suma', a: '0,1', b: '0,2', ancho: 64 });
  expect(estado).toMatchObject({ dados: ['opera', 'recorta'], resultado: 6553 + 13_107, coma: 16 });
  expect(motor.examinar(estado, 'caidos')).toBeNull();
});

describe('los bits', () => {
  it('las cifras se corren con su identificador, y las cuatro de la derecha se caen', () => {
    const antes = motor.reducir(motor.iniciar(POR), { tipo: 'sigue' }).estado;
    const despues = motor.reducir(antes, { tipo: 'sigue' }).estado;
    const [una, otra] = [cifrasDelMedio(antes), cifrasDelMedio(despues)];
    for (const { cual, bits, lugar } of una) {
      expect(otra.find((cifra) => cifra.cual === cual)).toEqual({ cual, bits, lugar: lugar - 4 });
    }
    expect(motor.examinar(despues, 'medio/3')?.padre).toBe('caidos');
    expect(motor.examinar(despues, 'medio/4')?.padre).toBe('medio');
  });

  it('cada uno dice lo que vale, y el primero lleva el signo', () => {
    const estado = motor.iniciar(POR);
    expect(motor.examinar(estado, 'a/cifra-3')?.explicacion).toBe(
      'Son de la fracción. Valen 1/2, 1/4, 1/8 y 1/16.',
    );
    expect(motor.examinar(estado, 'a/cifra-7')?.explicacion).toBe(
      'Son de la parte entera. Valen −32 768, 16 384, 8192 y 4096. El primero es el del signo.',
    );
    expect(motor.examinar(estado, 'a/cifra-8')).toBeNull();
    expect(motor.examinar(estado, 'medio/0')).toBeNull();
  });
});

it('un número que no se entiende o que no cabe se queda en 0', () => {
  expect(motor.iniciar({ ...POR, a: 'hola', b: '40000' }).guardados).toEqual([0, 0]);
});

it('sumar un paso cambia el número y empieza la cuenta', () => {
  const { estado, sucesos } = motor.reducir(acabar(ENTRE).estado, { tipo: 'suma-un-paso', cual: 'b' });
  expect(estado).toMatchObject({ guardados: [65_536, 196_609], dados: [], medio: null });
  expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
    'Se le suma un paso a `b`, que ahora guarda 196 609. La cuenta empieza otra vez.',
  ]);
});
