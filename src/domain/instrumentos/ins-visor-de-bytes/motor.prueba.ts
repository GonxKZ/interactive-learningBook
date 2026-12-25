import { describe, expect, it } from 'vitest';
import type { AccionDelVisor, AccionSuelta, ConfiguracionDelVisor, EstadoDelVisor } from './estado.ts';
import { cambiaLosBytes, motor } from './motor.ts';
import { codificar } from './texto.ts';

const configuracion = (cambios: Partial<ConfiguracionDelVisor> = {}): ConfiguracionDelVisor => ({
  bytes: codificar('hola'),
  cursor: 0,
  orden: 'little',
  como: 'u8',
  guion: [],
  ...cambios,
});

const partida = (cambios: Partial<ConfiguracionDelVisor> = {}): EstadoDelVisor =>
  motor.iniciar(configuracion(cambios));

const tras = (estado: EstadoDelVisor, ...acciones: readonly AccionDelVisor[]): EstadoDelVisor =>
  acciones.reduce((anterior, accion) => motor.reducir(anterior, accion).estado, estado);

const loQueSeCuenta = (estado: EstadoDelVisor, accion: AccionDelVisor): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

const primeros = ({ bytes }: EstadoDelVisor, cuantos: number): readonly number[] => bytes.slice(0, cuantos);

describe('empezar', () => {
  it('completa la tira con ceros hasta dieciséis bytes', () => {
    expect(partida().bytes).toEqual([0x68, 0x6f, 0x6c, 0x61, ...Array.from({ length: 12 }, () => 0)]);
  });

  it('se queda con los dieciséis primeros si llegan más', () => {
    expect(partida({ bytes: Array.from({ length: 20 }, (_, i) => i) }).bytes).toHaveLength(16);
  });
});

describe('cambiar de lectura', () => {
  it('no toca los bytes y dice qué sale', () => {
    const estado = tras(partida(), { tipo: 'leer-como', como: 'u32' });
    expect(estado.bytes).toEqual(partida().bytes);
    expect(estado.como).toBe('u32');
    expect(loQueSeCuenta(partida(), { tipo: 'leer-como', como: 'u32' })).toBe(
      'Los bytes no cambian. Leídos como entero de 4 bytes son 1\u202F634\u202F496\u202F360.',
    );
    expect(loQueSeCuenta(partida(), { tipo: 'leer-como', como: 'latin-1' })).toBe(
      'Los bytes no cambian. Leídos como texto en Latin-1 son «hola».',
    );
  });

  it('dice dónde se para si los bytes no son UTF-8', () => {
    const latino = partida({ bytes: [0x63, 0x61, 0x66, 0xe9] });
    expect(loQueSeCuenta(latino, { tipo: 'leer-como', como: 'utf-8' })).toBe(
      'Los bytes no cambian. Leídos como texto en UTF-8 son «caf», y el byte 3 no se puede leer.',
    );
  });

  it('un texto acaba en el primer byte a cero', () => {
    expect(motor.examinar(partida(), 'lecturas/latin-1')?.valor).toBe('«hola»');
    expect(motor.examinar(partida({ bytes: [] }), 'lecturas/latin-1')?.valor).toBe('un texto vacío');
  });
});

describe('cambiar de orden', () => {
  it('da la vuelta al número y no a los bytes', () => {
    const numero = partida({ bytes: [0x67, 0x45, 0x23, 0x01], como: 'u32' });
    expect(motor.examinar(numero, 'lecturas/u32')?.valor).toBe('19\u202F088\u202F743');
    expect(loQueSeCuenta(numero, { tipo: 'ordenar', orden: 'big' })).toBe(
      'Los bytes no cambian. En big-endian son 1\u202F732\u202F584\u202F193.',
    );
    expect(tras(numero, { tipo: 'ordenar', orden: 'big' }).bytes).toEqual(numero.bytes);
  });

  it('con un solo byte o con texto no cambia nada, y lo dice', () => {
    for (const como of ['u8', 'utf-8', 'latin-1'] as const) {
      expect(loQueSeCuenta(partida({ como }), { tipo: 'ordenar', orden: 'big' })).toBe(
        'Con esta lectura el orden no importa, porque los bytes se leen de uno en uno.',
      );
    }
  });
});

describe('mover el cursor', () => {
  it('lee desde otra dirección', () => {
    expect(loQueSeCuenta(partida(), { tipo: 'ir-a', lugar: 2 })).toBe(
      'Ahora se lee desde el byte 2. Leído como entero de 1 byte es 108.',
    );
    expect(tras(partida(), { tipo: 'ir-a', lugar: 2 }).cursor).toBe(2);
  });

  it('avisa si la lectura se sale de la tira', () => {
    const estado = tras(partida({ como: 'u32' }), { tipo: 'ir-a', lugar: 14 });
    expect(motor.examinar(estado, 'lecturas/u32')?.valor).toBe('No cabe');
    expect(loQueSeCuenta(partida({ como: 'u32' }), { tipo: 'ir-a', lugar: 14 })).toBe(
      'Ahora se lee desde el byte 14. Hacen falta 4 bytes y desde ahí solo quedan 2.',
    );
  });

  it('fuera de la tira no hay nada', () => {
    const antes = partida();
    for (const lugar of [-1, 16, 0.5]) {
      expect(motor.reducir(antes, { tipo: 'ir-a', lugar }).estado).toBe(antes);
    }
    expect(loQueSeCuenta(antes, { tipo: 'ir-a', lugar: 16 })).toBe('La tira tiene los bytes del 0 al 15.');
  });
});

describe('escribir', () => {
  it('un byte suelto', () => {
    const accion: AccionDelVisor = { tipo: 'escribir-byte', lugar: 1, valor: 0x61 };
    expect(primeros(tras(partida(), accion), 4)).toEqual([0x68, 0x61, 0x6c, 0x61]);
    expect(loQueSeCuenta(partida(), accion)).toBe('El byte 1 pasa de 6f a 61.');
    expect(loQueSeCuenta(partida(), { tipo: 'escribir-byte', lugar: 1, valor: 256 })).toBe(
      'En un byte caben los números de 0 a 255.',
    );
    expect(loQueSeCuenta(partida(), { tipo: 'escribir-byte', lugar: 16, valor: 1 })).toBe(
      'La tira tiene los bytes del 0 al 15.',
    );
  });

  it('un texto va en UTF-8 desde el cursor, con ceros detrás', () => {
    const estado = tras(partida(), { tipo: 'escribir-texto', texto: 'ñu' });
    expect(primeros(estado, 5)).toEqual([0xc3, 0xb1, 0x75, 0, 0]);
    expect(loQueSeCuenta(partida(), { tipo: 'escribir-texto', texto: 'ñu' })).toBe(
      'Escrito en UTF-8, «ñu» ocupa 3 bytes.',
    );
    expect(loQueSeCuenta(partida(), { tipo: 'escribir-texto', texto: 'a' })).toBe(
      'Escrito en UTF-8, «a» ocupa 1 byte.',
    );
    expect(loQueSeCuenta(partida(), { tipo: 'escribir-texto', texto: 'una frase demasiado larga' })).toBe(
      'Son 25 bytes, y desde el cursor solo quedan 16.',
    );
  });

  it('un número va en el orden que esté puesto', () => {
    const accion: AccionDelVisor = { tipo: 'escribir-numero', como: 'u32', numero: 80 };
    expect(primeros(tras(partida(), accion), 4)).toEqual([80, 0, 0, 0]);
    expect(primeros(tras(partida({ orden: 'big' }), accion), 4)).toEqual([0, 0, 0, 80]);
    expect(tras(partida(), accion).como).toBe('u32');
    expect(loQueSeCuenta(partida(), accion)).toBe('Se han escrito los bytes `50 00 00 00`.');
    expect(loQueSeCuenta(partida(), { tipo: 'escribir-numero', como: 'u8', numero: 300 })).toBe(
      'Ese número no cabe en un entero de 1 byte.',
    );
    // Uno con decimales sí cabe. Lo que pasa es que no es un entero.
    expect(loQueSeCuenta(partida(), { tipo: 'escribir-numero', como: 'u32', numero: 1.5 })).toBe(
      'Aquí va un entero, y 1,5 no lo es.',
    );
    expect(loQueSeCuenta(partida(), { tipo: 'escribir-numero', como: 'u32', numero: Number.NaN })).toBe(
      'Aquí va un entero.',
    );
    expect(loQueSeCuenta(partida({ cursor: 14 }), accion)).toBe(
      'Son 4 bytes, y desde el cursor solo quedan 2.',
    );
  });
});

describe('romper y arreglar un texto', () => {
  const cafe = partida({ bytes: codificar('café'), como: 'latin-1' });

  it('guardar en UTF-8 lo que se leyó en Latin-1 lo hace crecer', () => {
    const roto = tras(cafe, { tipo: 'romper' });
    expect(primeros(roto, 8)).toEqual([...codificar('cafÃ©'), 0]);
    expect(loQueSeCuenta(cafe, { tipo: 'romper' })).toBe(
      'El programa lee «cafÃ©» y guarda eso en UTF-8. De 5 bytes pasa a 7.',
    );
  });

  it('se deshace andando hacia atrás', () => {
    const roto = tras(cafe, { tipo: 'romper' }, { tipo: 'romper' });
    expect(tras(roto, { tipo: 'arreglar' }, { tipo: 'arreglar' }).bytes).toEqual(cafe.bytes);
    expect(loQueSeCuenta(tras(cafe, { tipo: 'romper' }), { tipo: 'arreglar' })).toBe(
      'Escrito en Latin-1, «cafÃ©» vuelve a ser `63 61 66 c3 a9`.',
    );
  });

  it('dice por qué no puede', () => {
    const lleno = tras(cafe, { tipo: 'romper' }, { tipo: 'romper' });
    expect(motor.reducir(lleno, { tipo: 'romper' }).estado).toBe(lleno);
    expect(loQueSeCuenta(lleno, { tipo: 'romper' })).toBe('Son 19 bytes, y desde el cursor solo quedan 16.');
    expect(loQueSeCuenta(partida({ bytes: [0xe9] }), { tipo: 'arreglar' })).toBe(
      'Estos bytes no son UTF-8, así que no hay nada que deshacer.',
    );
    expect(loQueSeCuenta(partida({ bytes: codificar('5 €') }), { tipo: 'arreglar' })).toBe(
      'Hay letras que Latin-1 no sabe escribir, así que este texto no se rompió de esta manera.',
    );
  });
});

describe('saber de antemano si una acción toca los bytes', () => {
  const cafe = partida({ bytes: codificar('café') });

  it('romper y arreglar tocan los que no son ASCII', () => {
    expect(cambiaLosBytes(cafe, { tipo: 'romper' })).toBe(true);
    expect(cambiaLosBytes(tras(cafe, { tipo: 'romper' }), { tipo: 'arreglar' })).toBe(true);
    expect(cambiaLosBytes(partida(), { tipo: 'romper' })).toBe(false);
    expect(cambiaLosBytes(partida(), { tipo: 'arreglar' })).toBe(false);
  });

  it('lo que el motor rechaza no los toca', () => {
    const lleno = tras(cafe, { tipo: 'romper' }, { tipo: 'romper' });
    expect(cambiaLosBytes(lleno, { tipo: 'romper' })).toBe(false);
    expect(cambiaLosBytes(partida({ bytes: [0xe9] }), { tipo: 'arreglar' })).toBe(false);
  });
});

describe('seguir el guion', () => {
  const guion: readonly AccionSuelta[] = [
    { tipo: 'leer-como', como: 'latin-1' },
    { tipo: 'ordenar', orden: 'big' },
  ];

  it('hace lo que toca y termina', () => {
    const inicio = partida({ guion });
    expect(motor.siguiente(inicio)).toEqual({ tipo: 'seguir' });
    const uno = tras(inicio, { tipo: 'seguir' });
    expect(uno).toMatchObject({ como: 'latin-1', dados: 1 });
    const final = tras(uno, { tipo: 'seguir' });
    expect(final.orden).toBe('big');
    expect(motor.siguiente(final)).toBeNull();
    expect(motor.reducir(final, { tipo: 'seguir' }).estado).toBe(final);
    expect(loQueSeCuenta(final, { tipo: 'seguir' })).toBe('La escena ha terminado. Los bytes son tuyos.');
  });

  it('lo que haga el lector no gasta pasos del guion', () => {
    expect(tras(partida({ guion }), { tipo: 'ir-a', lugar: 3 }).dados).toBe(0);
  });
});

describe('describir', () => {
  it('dice qué va a pasar', () => {
    const casos: readonly (readonly [AccionDelVisor, string])[] = [
      [{ tipo: 'leer-como', como: 'f32' }, 'Lee como número con decimales de 4 bytes'],
      [{ tipo: 'leer-como', como: 'utf-8' }, 'Lee como texto en UTF-8'],
      [{ tipo: 'ir-a', lugar: 3 }, 'Lee desde el byte 3'],
      [{ tipo: 'ordenar', orden: 'big' }, 'Lee en big-endian'],
      [{ tipo: 'escribir-byte', lugar: 2, valor: 255 }, 'Escribe ff en el byte 2'],
      [{ tipo: 'escribir-byte', lugar: 2, valor: 256 }, 'Escribe 256 en el byte 2'],
      [{ tipo: 'escribir-texto', texto: 'sí' }, 'Escribe «sí»'],
      [{ tipo: 'escribir-numero', como: 'u16', numero: -5 }, 'Escribe −5 como entero de 2 bytes'],
      [
        { tipo: 'escribir-numero', como: 'u64', numero: 9_007_199_254_740_993n },
        'Escribe 9\u202F007\u202F199\u202F254\u202F740\u202F993 como entero de 8 bytes',
      ],
      [{ tipo: 'romper' }, 'Lee el texto como Latin-1 y guárdalo en UTF-8'],
      [{ tipo: 'arreglar' }, 'Deshaz una vuelta de Latin-1 a UTF-8'],
      [{ tipo: 'seguir' }, 'Sigue, aunque la escena ha terminado'],
    ];
    for (const [accion, esperado] of casos) expect(motor.describir(accion, partida())).toBe(esperado);
    const conGuion = partida({ guion: [{ tipo: 'ordenar', orden: 'big' }] });
    expect(motor.describir({ tipo: 'seguir' }, conGuion)).toBe('Lee en big-endian');
  });
});

describe('las piezas', () => {
  it('son la tira y las lecturas', () => {
    expect(motor.piezas(partida())).toEqual(['tira', 'lecturas']);
    expect(motor.examinar(partida(), 'tira')).toMatchObject({
      valor: '68 6f 6c 61 00 00 00 00 00 00 00 00 00 00 00 00',
    });
    expect(motor.examinar(partida(), 'tira')?.partes).toHaveLength(16);
    expect(motor.examinar(partida(), 'lecturas')).toMatchObject({
      valor: 'Entero de 1 byte: 104',
      partes: [
        'lecturas/u8',
        'lecturas/u16',
        'lecturas/u32',
        'lecturas/u64',
        'lecturas/f32',
        'lecturas/f64',
        'lecturas/latin-1',
        'lecturas/utf-8',
      ],
    });
    for (const id of ['otra', 'tira/byte-16', 'tira/byte-01', 'lecturas/u128']) {
      expect(motor.examinar(partida(), id)).toBeNull();
    }
  });

  it('un byte dice cuánto pesa en la lectura que está puesta', () => {
    const numero = partida({ como: 'u32' });
    expect(motor.examinar(numero, 'tira/byte-1')).toMatchObject({
      padre: 'tira',
      nombre: 'Byte 1',
      valor: '6f',
      explicacion: 'En esta lectura se multiplica por 256.',
      cifras: [
        { nombre: 'en decimal', valor: '111' },
        { nombre: 'peso', valor: '256' },
      ],
      relaciones: [{ tipo: 'alimenta', hacia: 'lecturas/u32' }],
    });
    expect(motor.examinar(tras(numero, { tipo: 'ordenar', orden: 'big' }), 'tira/byte-1')?.explicacion).toBe(
      'En esta lectura se multiplica por 256².',
    );
    expect(motor.examinar(numero, 'tira/byte-4')).toMatchObject({
      explicacion: 'Esta lectura no llega hasta aquí.',
      relaciones: [],
    });
    expect(motor.examinar(partida({ como: 'f32' }), 'tira/byte-3')?.explicacion).toBe(
      'Forma parte del número con decimales. Aquí los bits se reparten entre signo, exponente y fracción.',
    );
  });

  it('en un texto dice qué papel hace', () => {
    const texto = partida({ bytes: [...codificar('a€'), 0x80], como: 'utf-8' });
    const papeles = [0, 1, 2, 3, 4, 5].map((i) => motor.examinar(texto, `tira/byte-${i}`)?.explicacion);
    expect(papeles).toEqual([
      'Es «a», U+0061, entera.',
      'Empieza «€», U+20AC, que ocupa 3 bytes.',
      'Sigue a «€».',
      'Sigue a «€».',
      'La lectura se para aquí, porque es de continuación y no hay ningún carácter empezado.',
      'Esta lectura no llega hasta aquí.',
    ]);
    const latin = partida({ bytes: codificar('é'), como: 'latin-1' });
    expect(motor.examinar(latin, 'tira/byte-0')?.explicacion).toBe('En Latin-1 es «Ã», U+00C3.');
  });

  it('una lectura cuenta lo que necesita saber el lector', () => {
    expect(motor.examinar(partida({ bytes: [0xfb] }), 'lecturas/u8')).toMatchObject({
      nombre: 'Entero de 1 byte',
      valor: '251',
      explicacion: 'Con signo sería −5.',
    });
    expect(motor.examinar(partida(), 'lecturas/u16')?.explicacion).toBe('Con signo o sin él vale lo mismo.');
    expect(motor.examinar(partida(), 'lecturas/f32')?.explicacion).toBe(
      'El tipo `float` de C, leído en little-endian.',
    );
    expect(motor.examinar(partida(), 'lecturas/f64')?.explicacion).toBe(
      'El tipo `double` de C, leído en little-endian.',
    );
    expect(motor.examinar(partida(), 'lecturas/latin-1')?.explicacion).toBe(
      'Cada byte es una letra. El texto acaba en el primer byte a cero.',
    );
    expect(motor.examinar(partida(), 'lecturas/utf-8')?.explicacion).toBe(
      '4 bytes y 4 puntos de código. El texto acaba en el primer byte a cero.',
    );
    expect(motor.examinar(partida({ bytes: [0x61, 0xff] }), 'lecturas/utf-8')).toMatchObject({
      valor: '«a», y ahí se para',
      explicacion: 'El byte 1 no empieza ningún carácter.',
    });
    expect(motor.examinar(partida({ cursor: 12 }), 'lecturas/u64')?.explicacion).toBe(
      'Hacen falta 8 bytes y desde el cursor solo quedan 4.',
    );
  });
});

describe('los invariantes', () => {
  it('notan una tira estropeada', () => {
    const seCumplen = (estado: EstadoDelVisor): readonly boolean[] =>
      motor.invariantes.map(({ seCumple }) => seCumple(estado));
    expect(seCumplen(partida())).toEqual([true, true]);
    expect(seCumplen({ ...partida(), bytes: [1] })).toEqual([false, true]);
    expect(seCumplen({ ...partida(), bytes: partida().bytes.with(3, 256) })).toEqual([false, true]);
    expect(seCumplen({ ...partida(), cursor: 16 })).toEqual([true, false]);
  });
});
