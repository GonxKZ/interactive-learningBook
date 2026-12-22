import { describe, expect, it } from 'vitest';
import { valorEscrito } from './lectura.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const OCHO: Configuracion = {
  exponente: 4,
  fraccion: 3,
  subnormales: true,
  modo: 'al-par',
  valor: '6,5',
};
const AVANZAR: Accion = { tipo: 'avanzar' };

function hacer(configuracion: Partial<Configuracion>, ...acciones: readonly Accion[]): Estado {
  return acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ ...OCHO, ...configuracion }),
  );
}

/** Lo que se va contando desde el número escrito hasta sus bits. */
function historia(configuracion: Partial<Configuracion>): readonly string[] {
  const textos: string[] = [];
  let estado = motor.iniciar({ ...OCHO, ...configuracion });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return textos;
}

const final = (configuracion: Partial<Configuracion>, ...despues: readonly Accion[]): Estado =>
  hacer(configuracion, AVANZAR, AVANZAR, AVANZAR, AVANZAR, AVANZAR, ...despues);

const bits = ({ resultado }: Estado): string | null =>
  resultado === null
    ? null
    : [resultado.bits.signo, resultado.bits.exponente, resultado.bits.fraccion].join(' ');

const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('de un número a sus bits', () => {
  it('6,5 existe en el formato de ocho bits', () => {
    expect(historia({})).toEqual([
      '6,5 está en la ventana que va de 4 a 8, así que su exponente es 2.',
      'La ventana está partida en 8 pasos de 0,5. El número cae justo en el paso 5.',
      '6,5 es uno de los números del formato y no hay que elegir.',
      'Se guarda 6,5, sin error.',
      'El exponente 2 se guarda como 2 + 7 = 9, o sea `1001`. La fracción es el paso 5, `101`.',
    ]);
    expect(bits(final({}))).toBe('0 1001 101');
  });

  it('con un bit menos de fracción hay un empate', () => {
    const textos = historia({ fraccion: 2 });
    expect(textos[1]).toBe(
      'La ventana está partida en 4 pasos de 1. El número cae entre el paso 2 y el 3, a 2,5 pasos del principio.',
    );
    expect(textos[2]).toBe('6,5 no está en el formato. Por debajo tiene el 6 y por encima, el 7.');
    expect(textos[3]).toBe('Está a la misma distancia de los dos. Gana el 6, porque su último bit es un 0.');
    expect(bits(final({ fraccion: 2 }))).toBe('0 1001 10');
  });

  it('0,1 va al más cercano', () => {
    expect(historia({ valor: '0,1' })[3]).toBe('El más cercano es 0,1015625. El otro está más lejos.');
    expect(valor(final({ valor: '0,1' }), 'resultado')).toBe('0,1015625');
  });

  it('con un modo dirigido no se miran las distancias', () => {
    expect(historia({ valor: '0,1', modo: 'hacia-cero' })[3]).toBe(
      'Se redondea hacia cero, así que se guarda 0,09375.',
    );
    expect(historia({ valor: '-0,1', modo: 'hacia-abajo' })[3]).toBe(
      'Se redondea hacia abajo, así que se guarda −0,1015625.',
    );
    expect(historia({ valor: '0,1', modo: 'hacia-arriba' })[3]).toBe(
      'Se redondea hacia arriba, así que se guarda 0,1015625.',
    );
  });

  it('con un número negativo, el vecino de abajo es el más negativo', () => {
    expect(historia({ valor: '-0,1' })[2]).toBe(
      '−0,1 no está en el formato. Por debajo tiene el −0,1015625 y por encima, el −0,09375.',
    );
    expect(bits(final({ valor: '-0,1' }))).toBe('1 0011 101');
  });

  it('un número más pequeño que el menor normal es subnormal', () => {
    expect(historia({ valor: '0,003' })).toEqual([
      '0,003 no llega al menor número normal, que es 0,015625. Está en la zona de los subnormales.',
      'Desde el cero hasta 0,015625 hay 8 pasos de 0,001953125. El número cae entre el paso 1 y el 2, a 1,536 pasos del principio.',
      '0,003 no está en el formato. Por debajo tiene el 0,001953125 y por encima, el 0,00390625.',
      'El más cercano es 0,00390625. El otro está más lejos.',
      'El campo del exponente se queda a cero, `0000`, y avisa de que delante no hay un 1. La fracción es el paso 2, `010`.',
    ]);
  });

  it('sin subnormales, ese número cae en el hueco', () => {
    const textos = historia({ valor: '0,003', subnormales: false });
    expect(textos[0]).toBe(
      '0,003 no llega al menor número normal, que es 0,015625. Está en el hueco que rodea al cero.',
    );
    expect(textos[1]).toBe('En el hueco no hay ningún número entre el 0 y 0,015625.');
    expect(textos[3]).toBe('El más cercano es 0. El otro está más lejos.');
    expect(textos[4]).toBe('El cero se guarda con el exponente y la fracción a cero, `0000` y `000`.');
  });

  it('en mitad del hueco se guarda el 0, y no lo decide el último bit', () => {
    const sin = (escrito: string): string | undefined => historia({ valor: escrito, subnormales: false })[3];
    expect(sin('1/128')).toBe('Está a la misma distancia de los dos. Aquí se guarda el 0.');
    expect(sin('-1/128')).toBe('Está a la misma distancia de los dos. Aquí se guarda el −0.');
    expect(sin('0,0079')).toBe('El más cercano es 0,015625. El otro está más lejos.');
    expect(sin('0,0166015625')).toBe(
      'Está a la misma distancia de los dos. Gana el 0,015625, porque su último bit es un 0.',
    );
    expect(historia({ valor: '1/1024' })[3]).toBe(
      'Está a la misma distancia de los dos. Gana el 0, porque su último bit es un 0.',
    );
  });

  it('el −0 conserva su signo de principio a fin', () => {
    for (const escrito of ['-0', '−0', ' -0,0']) {
      expect(historia({ valor: escrito })).toEqual([
        '−0 no está en ninguna ventana. Tiene un patrón de bits para él.',
        'No hay ningún paso que contar.',
        '−0 es uno de los números del formato y no hay que elegir.',
        'Se guarda −0, sin error.',
        'El cero se guarda con el exponente y la fracción a cero, `0000` y `000`.',
      ]);
    }
    const guardado = final({ valor: '-0' });
    expect(bits(guardado)).toBe('1 0000 000');
    expect(valor(guardado, 'numero')).toBe('−0');
    expect(valor(hacer({ valor: '-0' }, AVANZAR, AVANZAR, AVANZAR), 'vecino-de-abajo')).toBe('−0');
  });

  it('el signo del cero se puede cambiar, y solo lo tiene el cero', () => {
    const cambiar: Accion = { tipo: 'bit', campo: 'signo', lugar: 0 };
    expect(valor(final({ valor: '0' }, cambiar), 'numero')).toBe('−0');
    expect(valor(final({ valor: '-0' }, cambiar), 'numero')).toBe('0');
    expect(valor(final({ valor: '6,5' }, cambiar), 'numero')).toBe('−6,5');
    expect(valor(hacer({ valor: '-6,5' }), 'numero')).toBe('−6,5');
    expect(valor(hacer({ valor: '1-0' }), 'numero')).toBe('no es un número');
  });

  it('si pasa del mayor acaba en infinito', () => {
    expect(historia({ valor: '250' })).toEqual([
      '250 está en la ventana que va de 128 a 256, así que su exponente es 7.',
      'La ventana está partida en 8 pasos de 16. El número cae entre el paso 7 y el 8, a 7,625 pasos del principio.',
      '250 pasa del mayor número del formato, que es 240. Por encima solo queda +∞.',
      'El límite está en 248, a medio paso del 240. El número llega hasta él y se guarda +∞.',
      'El infinito se guarda con el exponente a unos, `1111`, y la fracción a cero, `000`.',
    ]);
    expect(historia({ valor: '247' })[3]).toBe(
      'El límite está en 248, a medio paso del 240. El número no llega y se guarda 240.',
    );
    expect(historia({ valor: '-1000' })[0]).toBe(
      '−1000 está fuera de todas las ventanas. La última acaba en 256.',
    );
    expect(historia({ valor: '-1000' })[3]).toBe(
      'El límite está en −248, a medio paso del −240. El número llega hasta él y se guarda −∞.',
    );
    expect(historia({ valor: '1000', modo: 'hacia-cero' })[3]).toBe(
      'Se redondea hacia cero, así que se guarda 240.',
    );
  });

  it('el cero tiene su propia historia', () => {
    expect(historia({ valor: '0' })).toEqual([
      '0 no está en ninguna ventana. Tiene un patrón de bits para él.',
      'No hay ningún paso que contar.',
      '0 es uno de los números del formato y no hay que elegir.',
      'Se guarda 0, sin error.',
      'El cero se guarda con el exponente y la fracción a cero, `0000` y `000`.',
    ]);
  });

  it('con lo que no es un número no hace nada', () => {
    const estado = hacer({ valor: 'patata' });
    expect(motor.siguiente(estado)).toBeNull();
    const { estado: despues, sucesos } = motor.reducir(estado, AVANZAR);
    expect(despues).toEqual(estado);
    expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Eso no se puede leer como un número. Escríbelo con cifras, como 6,5 o 1e-3.',
    ]);
    expect(valor(estado, 'numero')).toBe('no es un número');
  });

  it('un tamaño imposible se lleva al más cercano que vale', () => {
    expect(motor.iniciar({ ...OCHO, exponente: 0, fraccion: 90 }).formato).toEqual({
      exponente: 2,
      fraccion: 23,
      subnormales: true,
    });
    expect(motor.iniciar({ ...OCHO, exponente: Number.NaN, fraccion: 2.6 }).formato).toEqual({
      exponente: 2,
      fraccion: 3,
      subnormales: true,
    });
  });
});

describe('lo que hace el lector', () => {
  it('escribir otro número vuelve a empezar con el mismo formato', () => {
    const estado = final({}, { tipo: 'escribir', texto: '0,1' });
    expect(estado).toEqual(motor.iniciar({ ...OCHO, valor: '0,1' }));
  });

  it('pasa al número siguiente y al anterior', () => {
    const arriba = final({}, { tipo: 'vecino', hacia: 'arriba' });
    expect([valor(arriba, 'resultado'), bits(arriba)]).toEqual(['7', '0 1001 110']);
    const abajo = final({}, { tipo: 'vecino', hacia: 'abajo' });
    expect([valor(abajo, 'resultado'), bits(abajo)]).toEqual(['6', '0 1001 100']);
  });

  it('de una ventana a otra pasa sin darse cuenta', () => {
    const estado = final({ valor: '7,5' }, { tipo: 'vecino', hacia: 'arriba' });
    expect([valor(estado, 'resultado'), bits(estado)]).toEqual(['8', '0 1010 000']);
  });

  it('cruza el cero, donde hay dos, y se salta el hueco', () => {
    const hacia = (
      valorInicial: string,
      sentido: 'arriba' | 'abajo',
      subnormales = true,
    ): string | undefined =>
      valor(final({ valor: valorInicial, subnormales }, { tipo: 'vecino', hacia: sentido }), 'resultado');
    expect(hacia('0', 'abajo')).toBe('−0,001953125');
    expect(hacia('1/512', 'abajo')).toBe('0');
    expect(hacia('-1/512', 'arriba')).toBe('−0');
    expect(hacia('0', 'arriba', false)).toBe('0,015625');
    expect(hacia('1/64', 'abajo', false)).toBe('0');
  });

  it('detrás del infinito no hay nada', () => {
    const infinito = final({ valor: '240' }, { tipo: 'vecino', hacia: 'arriba' });
    expect(valor(infinito, 'resultado')).toBe('+∞');
    const otra = motor.reducir(infinito, { tipo: 'vecino', hacia: 'arriba' });
    expect(otra.estado).toEqual(infinito);
    expect(otra.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Más allá de +∞ no hay ningún número.',
    ]);
    expect(valor(motor.reducir(infinito, { tipo: 'vecino', hacia: 'abajo' }).estado, 'resultado')).toBe(
      '240',
    );
  });

  it('enciende y apaga bits', () => {
    const doble = final({}, { tipo: 'bit', campo: 'exponente', lugar: 1 });
    expect([valor(doble, 'resultado'), bits(doble)]).toEqual(['26', '0 1011 101']);
    const negativo = final({}, { tipo: 'bit', campo: 'signo', lugar: 0 });
    expect(valor(negativo, 'resultado')).toBe('−6,5');
    const vuelta = motor.reducir(negativo, { tipo: 'bit', campo: 'signo', lugar: 0 }).estado;
    expect(vuelta).toEqual(final({}, { tipo: 'escribir', texto: '6,5' }, ...Array<Accion>(5).fill(AVANZAR)));
  });

  it('con el exponente a unos sale un NaN, y de ahí no se pasa a ningún vecino', () => {
    const uno = final({ valor: '1,5' }, { tipo: 'bit', campo: 'exponente', lugar: 3 });
    expect([valor(uno, 'resultado'), bits(uno)]).toEqual(['`NaN`', '0 1111 100']);
    const otra = motor.reducir(uno, { tipo: 'vecino', hacia: 'arriba' });
    expect(otra.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Un `NaN` no tiene vecinos, porque no está en ningún sitio de la recta.',
    ]);
  });

  it('sin subnormales, los bits de uno de ellos se leen como cero', () => {
    const estado = final({ valor: '0', subnormales: false }, { tipo: 'bit', campo: 'fraccion', lugar: 0 });
    expect([valor(estado, 'resultado'), bits(estado)]).toEqual(['0', '0 0000 001']);
  });

  it('explica por qué no puede hacer algo', () => {
    const texto = (estado: Estado, accion: Accion): string[] => {
      const paso = motor.reducir(estado, accion);
      expect(paso.estado).toEqual(estado);
      return paso.sucesos.map((suceso) => motor.narrar(suceso).texto);
    };
    expect(texto(hacer({}), { tipo: 'vecino', hacia: 'arriba' })).toEqual([
      'Todavía no hay nada guardado. Avanza hasta que aparezcan los bits.',
    ]);
    expect(texto(hacer({}), { tipo: 'bit', campo: 'signo', lugar: 0 })).toEqual([
      'Todavía no hay nada guardado. Avanza hasta que aparezcan los bits.',
    ]);
    expect(texto(final({}), { tipo: 'bit', campo: 'fraccion', lugar: 3 })).toEqual([
      'Ese campo no tiene ningún bit en ese lugar.',
    ]);
    expect(texto(final({}), AVANZAR)).toEqual(['Ya está guardado. Escribe otro número o cambia algún bit.']);
  });
});

describe('las piezas', () => {
  it('aparecen a medida que hacen falta', () => {
    expect(motor.piezas(hacer({}))).toEqual(['numero', 'formato']);
    expect(motor.piezas(hacer({}, AVANZAR))).toEqual(['numero', 'formato', 'ventana']);
    expect(motor.piezas(hacer({ fraccion: 2 }, AVANZAR, AVANZAR, AVANZAR))).toEqual([
      'numero',
      'formato',
      'ventana',
      'vecino-de-abajo',
      'vecino-de-arriba',
    ]);
    expect(motor.piezas(final({}))).toEqual(['numero', 'formato', 'ventana', 'vecino-de-abajo', 'resultado']);
  });

  it('el formato enseña sus campos y cada campo, sus bits', () => {
    const estado = final({});
    expect(motor.examinar(estado, 'formato')?.partes).toEqual([
      'formato/signo',
      'formato/exponente',
      'formato/fraccion',
    ]);
    expect(motor.examinar(estado, 'formato')?.valor).toBe('8 bits');
    expect(motor.examinar(estado, 'formato/exponente')?.partes).toEqual([
      'formato/exponente/bit-3',
      'formato/exponente/bit-2',
      'formato/exponente/bit-1',
      'formato/exponente/bit-0',
    ]);
    expect(valor(estado, 'formato/exponente')).toBe('1001');
    expect(valor(estado, 'formato/exponente/bit-3')).toBe('1');
    expect(valor(estado, 'formato/fraccion/bit-1')).toBe('0');
    expect(valor(hacer({}), 'formato/fraccion/bit-1')).toBe('sin escribir');
    expect(motor.examinar(estado, 'formato/fraccion/bit-3')).toBeNull();
    expect(motor.examinar(estado, 'formato/otro')).toBeNull();
    expect(motor.examinar(estado, 'otra')).toBeNull();
  });

  it('no enseñan lo que aún no se ha encontrado', () => {
    for (const id of ['ventana', 'vecino-de-abajo', 'vecino-de-arriba', 'resultado']) {
      expect(motor.examinar(hacer({}), id)).toBeNull();
    }
  });

  it('el resultado dice cuánto se ha equivocado', () => {
    const cifras = motor
      .examinar(final({ valor: '0,1' }), 'resultado')
      ?.cifras?.map(({ nombre, valor: v }) => [nombre, v]);
    expect(cifras).toEqual([
      ['Error', '0,0015625'],
      ['Error en ulps', '0,2'],
    ]);
  });

  it('la ventana dice de dónde a dónde va y cuánto se separan sus números', () => {
    expect(valor(final({}), 'ventana')).toBe('de 4 a 8');
    expect(valor(final({ valor: '-6,5' }), 'ventana')).toBe('de −8 a −4');
    expect(valor(final({ valor: '0,003' }), 'ventana')).toBe('de 0 a 0,015625');
    expect(valor(final({ valor: '1000' }), 'ventana')).toBe('más allá de 256');
    expect(valor(final({ valor: '0' }), 'ventana')).toBe('de 0 a 0,015625');
  });
});

/** Lo que se lee de una pieza, sin lo que ya prueban otras: el valor, las partes y el padre. */
const leer = (estado: Estado, id: string) => {
  const pieza = motor.examinar(estado, id);
  return (
    pieza && {
      nombre: pieza.nombre,
      explicacion: pieza.explicacion,
      cifras: pieza.cifras?.map(({ nombre, valor: suyo }) => `${nombre}: ${suyo}`) ?? [],
      relaciones: pieza.relaciones.map(({ tipo, hacia, explicacion }) => `${tipo} ${hacia}: ${explicacion}`),
    }
  );
};

describe('lo que se lee en cada pieza', () => {
  it.each([
    [
      '6,5',
      true,
      'Va de una potencia de dos a la siguiente. La elige el exponente, y dentro de ella los números están igual de separados.',
      ['Distancia entre vecinos: 0,5'],
    ],
    [
      '0,003',
      true,
      'El trozo de recta que queda por debajo del menor número normal.',
      ['Distancia entre vecinos: 0,001953125'],
    ],
    ['0,003', false, 'El trozo de recta que queda por debajo del menor número normal.', []],
    ['1000', true, 'El exponente que haría falta no cabe en el campo.', []],
  ])('la ventana de %s, con subnormales: %s', (escrito, subnormales, explicacion, cifras) => {
    expect(leer(final({ valor: escrito, subnormales }), 'ventana')).toEqual({
      nombre: 'La ventana',
      explicacion,
      cifras,
      relaciones: ['controla formato/exponente: Decide qué se escribe en ese campo.'],
    });
  });

  it.each([
    ['0,1', 'vecino-de-arriba', 'vecino-de-abajo'],
    ['-0,1', 'vecino-de-abajo', 'vecino-de-arriba'],
  ])('de los dos vecinos de %s, el elegido es el %s', (escrito, elegido, otro) => {
    const estado = final({ valor: escrito });
    expect(leer(estado, elegido)?.relaciones).toEqual(['transforma resultado: Es el que se guarda.']);
    expect(leer(estado, otro)?.relaciones).toEqual([]);
    expect(leer(estado, 'vecino-de-abajo')).toMatchObject({
      nombre: 'El vecino de abajo',
      explicacion:
        'Uno de los dos números del formato entre los que está el escrito. En medio no hay ninguno más.',
    });
    expect(leer(estado, 'vecino-de-arriba')?.nombre).toBe('El vecino de arriba');
  });

  it('los vecinos tienen su valor antes de elegir, también en los negativos', () => {
    const vecinos = (escrito: string) => {
      const estado = hacer({ valor: escrito }, AVANZAR, AVANZAR, AVANZAR);
      return [valor(estado, 'vecino-de-abajo'), valor(estado, 'vecino-de-arriba')];
    };
    expect(vecinos('0,1')).toEqual(['0,09375', '0,1015625']);
    expect(vecinos('-0,1')).toEqual(['−0,1015625', '−0,09375']);
    expect(vecinos('0')).toEqual(['0', undefined]);
  });

  it('si el número existe, solo hay uno', () => {
    expect(leer(final({}), 'vecino-de-abajo')).toMatchObject({
      nombre: 'El número del formato',
      explicacion: 'El número escrito existe, así que no tiene que elegir entre dos.',
    });
  });

  it.each([
    ['al-par', 'al más cercano'],
    ['hacia-cero', 'hacia cero'],
    ['hacia-arriba', 'hacia arriba'],
    ['hacia-abajo', 'hacia abajo'],
  ] as const)('el resultado dice cómo se ha redondeado: %s', (modo, como) => {
    const estado = final({ valor: '0,1', modo });
    expect(leer(estado, 'resultado')).toMatchObject({
      nombre: 'El número guardado',
      relaciones: ['equivale formato: Los bits del formato son este número.'],
    });
    expect(leer(estado, 'resultado')?.explicacion).toContain(`Lo que queda después de redondear ${como}`);
    expect(motor.examinar(estado, 'resultado')?.termino).toBe('redondeo');
  });

  it('un infinito no tiene error que medir', () => {
    expect(leer(final({ valor: '1000' }), 'resultado')?.cifras).toEqual([]);
  });

  it.each([
    ['signo', 'El signo', 'Un 0 si el número es positivo y un 1 si es negativo.', 'Tamaño: 1 bit'],
    [
      'exponente',
      'El exponente',
      'Elige la ventana, con 7 sumados. Los números normales van del exponente −6 al 7.',
      'Tamaño: 4 bits',
    ],
    [
      'fraccion',
      'La fracción',
      'Dice en qué paso de la ventana está el número. El 1 de delante de la coma no se guarda.',
      'Tamaño: 3 bits',
    ],
  ])('el campo %s', (campo, nombre, explicacion, tamano) => {
    expect(leer(hacer({}), `formato/${campo}`)).toEqual({
      nombre,
      explicacion,
      cifras: [tamano],
      relaciones: [],
    });
  });

  it('los bits se escriben al final, y no cuando ya se sabe el resultado', () => {
    const elegido = hacer({}, AVANZAR, AVANZAR, AVANZAR, AVANZAR);
    expect(valor(elegido, 'resultado')).toBe('6,5');
    expect(valor(elegido, 'formato/exponente')).toBe('sin escribir');
    expect(leer(elegido, 'formato/fraccion/bit-2')).toMatchObject({
      nombre: 'Bit 2 de la fracción',
      explicacion: 'Todavía no se sabe qué va aquí.',
    });
    expect(valor(elegido, 'formato/fraccion/bit-2')).toBe('sin escribir');
    expect(leer(final({}), 'formato/exponente/bit-0')).toMatchObject({
      nombre: 'Bit 0 del exponente',
      explicacion: 'Se puede cambiar, y el número guardado cambia con él.',
    });
    expect(leer(final({}), 'formato/signo/bit-0')?.nombre).toBe('El bit de signo');
  });

  it.each(['otro/formato/signo', 'formato/signo/bit-0/mas', 'formato/signo/bit-1', 'formato/'])(
    '«%s» no es ninguna pieza',
    (id) => {
      expect(motor.examinar(final({}), id)).toBeNull();
    },
  );
});

describe('qué piezas señala cada paso', () => {
  const senaladas = (estado: Estado, accion: Accion): readonly string[] | undefined => {
    const [suceso] = motor.reducir(estado, accion).sucesos;
    return suceso && motor.narrar(suceso).piezas;
  };

  it('desde el número escrito hasta los bits', () => {
    let estado = hacer({ valor: '0,1' });
    const pasos: (readonly string[] | undefined)[] = [];
    for (let vez = 0; vez < 5; vez += 1) {
      pasos.push(senaladas(estado, AVANZAR));
      estado = motor.reducir(estado, AVANZAR).estado;
    }
    expect(pasos).toEqual([
      ['ventana'],
      undefined,
      ['vecino-de-abajo', 'vecino-de-arriba'],
      ['vecino-de-arriba', 'resultado'],
      [
        'formato/signo',
        'formato/signo/bit-0',
        ...['formato/exponente', 'formato/fraccion'].flatMap((campo) => [
          campo,
          ...(campo === 'formato/exponente' ? [3, 2, 1, 0] : [2, 1, 0]).map(
            (lugar) => `${campo}/bit-${String(lugar)}`,
          ),
        ]),
      ],
    ]);
  });

  it('al cambiar un bit solo se señala lo que ha cambiado', () => {
    expect(senaladas(final({}), { tipo: 'bit', campo: 'fraccion', lugar: 1 })).toEqual([
      'numero',
      'formato/fraccion',
      'formato/fraccion/bit-1',
      'vecino-de-abajo',
      'resultado',
    ]);
    expect(senaladas(hacer({}), { tipo: 'escribir', texto: '7' })).toEqual(['numero']);
  });

  it('cuenta en qué se ha convertido', () => {
    const contar = (estado: Estado, accion: Accion) =>
      motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);
    expect(contar(final({}), { tipo: 'bit', campo: 'fraccion', lugar: 1 })).toEqual([
      'Ahora los bits son `0 1001 111`, que es 7,5.',
    ]);
    expect(contar(final({}), { tipo: 'bit', campo: 'fraccion', lugar: 0 })).toEqual([
      'Ahora los bits son `0 1001 100`, que es 6.',
    ]);
    expect(contar(hacer({}), { tipo: 'escribir', texto: '0,1' })).toEqual([
      'Ahora el número es 0,1. Falta guardarlo.',
    ]);
    expect(contar(hacer({}), { tipo: 'escribir', texto: 'patata' })).toEqual([
      'Eso no se puede leer como un número. Escríbelo con cifras, como 6,5 o 1e-3.',
    ]);
  });
});

describe('los bordes', () => {
  it('con el resultado elegido y sin guardar todavía no se tocan los bits', () => {
    const elegido = hacer({}, AVANZAR, AVANZAR, AVANZAR, AVANZAR);
    for (const accion of [
      { tipo: 'vecino', hacia: 'arriba' },
      { tipo: 'bit', campo: 'signo', lugar: 0 },
    ] satisfies readonly Accion[])
      expect(motor.reducir(elegido, accion).estado).toBe(elegido);
  });

  it.each([-1, 0.5, 3])('no hay ningún bit en el lugar %s de la fracción', (lugar) => {
    const estado = final({});
    expect(motor.reducir(estado, { tipo: 'bit', campo: 'fraccion', lugar }).estado).toBe(estado);
  });

  it('por debajo de −∞ tampoco hay nada', () => {
    const infinito = final({ valor: '-1000' });
    const [suceso] = motor.reducir(infinito, { tipo: 'vecino', hacia: 'abajo' }).sucesos;
    expect(suceso?.texto).toBe('Más allá de −∞ no hay ningún número.');
  });

  it('sin subnormales, desde un patrón que se lee como cero se pasa al primer normal', () => {
    const cero = final({ valor: '0', subnormales: false }, { tipo: 'bit', campo: 'fraccion', lugar: 0 });
    expect(valor(cero, 'numero')).toBe('0');
    expect(valor(motor.reducir(cero, { tipo: 'vecino', hacia: 'arriba' }).estado, 'resultado')).toBe(
      '0,015625',
    );
  });

  it('un infinito al que se llega por los bits no es ningún número escrito', () => {
    const infinito = final({ valor: '240' }, { tipo: 'vecino', hacia: 'arriba' });
    expect(infinito.exacto).toBeNull();
    expect(valor(infinito, 'numero')).toBe('+∞');
  });
});

describe('cómo se describe cada acción', () => {
  it('avanzar dice qué viene', () => {
    let estado = hacer({});
    const nombres: string[] = [];
    for (let vez = 0; vez < 6; vez += 1) {
      nombres.push(motor.describir(AVANZAR, estado));
      estado = motor.reducir(estado, AVANZAR).estado;
    }
    expect(new Set(nombres).size).toBe(6);
    expect(nombres.at(-1)).toBe('Seguir');
  });

  it.each<[Accion, string]>([
    [{ tipo: 'escribir', texto: ' 0,1 ' }, 'Escribir otro número, «0,1»'],
    [{ tipo: 'escribir', texto: '  ' }, 'Escribir otro número, «vacío»'],
    [{ tipo: 'vecino', hacia: 'arriba' }, 'Pasar al número siguiente'],
    [{ tipo: 'vecino', hacia: 'abajo' }, 'Pasar al número anterior'],
    [{ tipo: 'bit', campo: 'signo', lugar: 0 }, 'Cambiar el bit de signo'],
    [{ tipo: 'bit', campo: 'exponente', lugar: 2 }, 'Cambiar en el exponente el bit 2'],
    [{ tipo: 'bit', campo: 'fraccion', lugar: 0 }, 'Cambiar en la fracción el bit 0'],
  ])('%o', (accion, esperado) => {
    expect(motor.describir(accion, hacer({}))).toBe(esperado);
  });
});

describe('los invariantes notan un estado roto', () => {
  const [esVecino, mediaUlp, losBits] = motor.invariantes;
  const bueno = final({ valor: '0,1' });
  const guardado = bueno.resultado;
  if (guardado === null) throw new Error('La historia ha terminado');

  it('un resultado que no es ninguno de los dos vecinos', () => {
    expect(esVecino?.seCumple(bueno)).toBe(true);
    expect(esVecino?.seCumple({ ...bueno, resultado: { ...guardado, orden: '40' } })).toBe(false);
    expect(esVecino?.seCumple({ ...bueno, vecinos: null })).toBe(false);
  });

  it('un error de más de media ulp, que solo se perdona sin subnormales o con otro modo', () => {
    expect(mediaUlp?.seCumple(bueno)).toBe(true);
    expect(mediaUlp?.seCumple({ ...bueno, resultado: { ...guardado, orden: '40' } })).toBe(false);
    expect(mediaUlp?.exigible?.(bueno)).toBe(true);
    expect(mediaUlp?.exigible?.({ ...bueno, modo: 'hacia-cero' })).toBe(false);
    expect(mediaUlp?.exigible?.(final({ subnormales: false }))).toBe(false);
  });

  it('unos bits que no son los del resultado, o con el signo cambiado', () => {
    const conBits = (cambios: Partial<typeof guardado.bits>): Estado => ({
      ...bueno,
      resultado: { ...guardado, bits: { ...guardado.bits, ...cambios } },
    });
    expect(losBits?.seCumple(bueno)).toBe(true);
    expect(losBits?.seCumple(conBits({ fraccion: '111' }))).toBe(false);
    expect(losBits?.seCumple(conBits({ signo: '1' }))).toBe(false);
    expect(losBits?.seCumple(final({ valor: '-0,1' }))).toBe(true);
  });
});

describe('leer lo escrito', () => {
  it('devuelve el valor exacto o nada', () => {
    expect(valorEscrito('0,1')).toBe('1/10');
    expect(valorEscrito('patata')).toBeNull();
  });
});
