import { describe, expect, it } from 'vitest';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import type { Agregado, Miembro } from '../comun/declaracion.ts';
import type { Colocacion } from '../comun/disposicion.ts';
import { escenariosDeStruct } from './escenarios.ts';
import { mesaDeStruct } from './mesa.ts';
import { motorDeStruct } from './motor.ts';
import type { AccionDeStruct, ConfiguracionDeStruct, EstadoDeStruct } from './motor.ts';

const { iniciar, reducir, narrar, describir, examinar, siguiente, invariantes } = motorDeStruct;

const m = (nombre: string, tipo: string, resto: Partial<Miembro> = {}): Miembro => ({
  nombre,
  tipo,
  ...resto,
});
const conMiembros = (...miembros: Miembro[]): ConfiguracionDeStruct => ({
  lenguaje: 'c',
  tipos: [],
  agregado: { nombre: 'S', clase: 'struct', miembros },
  elementosEnArray: 8,
  bytesPorLinea: 64,
});
/** Con tantos miembros distintos, la búsqueda del mejor orden no llega a acabar. */
const SIN_ACABAR = conMiembros(
  m('a', 'char', { alinear: 16 }),
  m('b', 'short', { alinear: 16 }),
  m('c', 'int', { alinear: 16 }),
  m('d', 'char', { alinear: 16 }),
  m('e', 'double'),
  m('f', 'int'),
  m('g', 'short'),
  m('h', 'char'),
  m('i', 'unsigned', { bits: 11 }),
  m('j', 'long', { bits: 23 }),
  m('k', 'char', { cuantos: 3 }),
  m('l', 'short', { cuantos: 3 }),
);
const HUECOS = conMiembros(m('a', 'char'), m('b', 'double'), m('c', 'char'));

/** Aplica las acciones y devuelve el estado final con lo que se ha contado en el último paso. */
function jugar(
  configuracion: ConfiguracionDeStruct,
  ...acciones: AccionDeStruct[]
): { readonly estado: EstadoDeStruct; readonly texto: string; readonly piezas: readonly string[] } {
  let estado = iniciar(configuracion);
  let texto = '';
  let piezas: readonly string[] = [];
  for (const accion of acciones) {
    const paso = reducir(estado, accion);
    estado = paso.estado;
    const contado = paso.sucesos.map(narrar);
    texto = contado.map((uno) => uno.texto).join(' ');
    piezas = contado.flatMap((uno) => uno.piezas ?? []);
  }
  return { estado, texto, piezas };
}
const orden = ({ agregado }: EstadoDeStruct): string =>
  agregado.miembros.map(({ nombre }) => nombre).join(' ');

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    await expect(leerMesa(mesaDeStruct)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });

  it('los números que dan los enunciados son los de la declaración', () => {
    const cabecera = escenariosDeStruct.find(({ id }) => id === 'bits-sueltos');
    const bits = cabecera?.configuracion.agregado.miembros.map(({ bits: suyos = 8 }) => suyos) ?? [];
    expect(bits.reduce((suma, uno) => suma + uno, 0)).toBe(44);
  });
});

describe('mover los miembros', () => {
  it('cambia el orden, vuelve a colocarlos todos y dice cuánto se ahorra', () => {
    const { estado, texto } = jugar(HUECOS, { tipo: 'mover-miembro', desde: 1, hacia: 0 });
    expect(orden(estado)).toBe('b a c');
    expect(estado.disposicion?.bytes).toBe(16);
    expect(siguiente(estado)).toBeNull();
    expect(texto).toBe('Con `b` el primero, `S` pasa de 24 a 16 bytes.');
  });

  it('hacia atrás se queda detrás del que ocupa el puesto anterior', () => {
    const { estado, texto } = jugar(HUECOS, { tipo: 'mover-miembro', desde: 0, hacia: 2 });
    expect(orden(estado)).toBe('b c a');
    expect(texto).toBe('Con `a` detrás de `c`, `S` pasa de 24 a 16 bytes.');
  });

  it('cuenta que el tamaño sigue igual cuando no cambia', () => {
    const { texto } = jugar(HUECOS, { tipo: 'mover-miembro', desde: 2, hacia: 0 });
    expect(texto).toBe('Con `c` el primero, `S` pasa de 24 a 16 bytes.');
    const igual = conMiembros(m('a', 'int'), m('b', 'int'));
    expect(jugar(igual, { tipo: 'mover-miembro', desde: 0, hacia: 1 }).texto).toBe(
      'Con `a` detrás de `b`, `S` sigue ocupando 8 bytes.',
    );
  });

  it('señala solo las piezas que han cambiado', () => {
    const { piezas } = jugar(HUECOS, { tipo: 'colocar-todo' }, { tipo: 'mover-miembro', desde: 1, hacia: 0 });
    expect(piezas).toContain('miembro/b');
    expect(piezas).toContain('relleno/miembro/b');
    expect(piezas).not.toContain('codigo/a');
    expect(piezas).toContain('codigo');
  });

  it('explica por qué no puede', () => {
    const fuera = jugar(HUECOS, { tipo: 'mover-miembro', desde: 5, hacia: 0 });
    expect(fuera.estado).toEqual(iniciar(HUECOS));
    expect(fuera.texto).toBe('Hay 3 miembros, y se ha pedido mover el que ocupa el puesto 6 al puesto 1.');
    expect(jugar(HUECOS, { tipo: 'mover-miembro', desde: 0, hacia: 3 }).texto).toContain('al puesto 4');
    expect(jugar(HUECOS, { tipo: 'mover-miembro', desde: 1, hacia: 1 }).texto).toBe('Ya está en ese puesto.');
    const flexible = conMiembros(m('n', 'int'), m('resto', 'char', { flexible: true }));
    const { estado, texto } = jugar(flexible, { tipo: 'mover-miembro', desde: 1, hacia: 0 });
    expect(orden(estado)).toBe('n resto');
    expect(texto).toBe('El miembro de array flexible tiene que ser el último de la struct.');
  });
});

describe('las demás maneras de cambiar la declaración', () => {
  it('el mejor orden baja a 16 bytes y lo multiplica por un millón', () => {
    const { estado, texto } = jugar(HUECOS, { tipo: 'ordenar-optimo' });
    expect(orden(estado)).toBe('b a c');
    expect(texto).toBe(
      'En el orden que menos ocupa, `S` pasa de 24 a 16 bytes. En un array de un millón se ahorran 7,6 MiB.',
    );
    expect(jugar(HUECOS, { tipo: 'ordenar-optimo' }, { tipo: 'ordenar-optimo' }).texto).toBe(
      'Ningún orden baja de 16 bytes, y este ya los ocupa.',
    );
  });

  it('si la búsqueda se corta antes de probarlos todos, no asegura que sea el mejor', () => {
    expect(
      jugar(SIN_ACABAR, { tipo: 'mover-miembro', desde: 4, hacia: 0 }, { tipo: 'ordenar-optimo' }).texto,
    ).toMatch(/^En el mejor orden que se ha encontrado, /u);
    const { estado, texto } = jugar(SIN_ACABAR, { tipo: 'ordenar-optimo' }, { tipo: 'ordenar-optimo' });
    expect(estado.optimo.demostrado).toBe(false);
    expect(texto).toBe(
      `Ocupa ${estado.optimo.bytes} bytes y no se ha encontrado un orden que ocupe menos, aunque quedan muchos sin probar.`,
    );
    expect(examinar(estado, 'regla')?.cifras?.at(-1)).toEqual({
      nombre: 'El mejor orden encontrado',
      valor: `${estado.optimo.bytes} bytes`,
      categoria: 'abi',
    });
  });

  it('empaquetar quita el relleno y cuenta los desalineados, y quitarlo lo devuelve', () => {
    const dos = conMiembros(m('a', 'char'), m('b', 'double'), m('c', 'int'));
    const una = jugar(dos, { tipo: 'alternar-empaquetado' });
    expect(una.texto).toBe(
      'Con `packed` no hay relleno, y `S` pasa de 24 a 13 bytes. Quedan 2 miembros desalineados.',
    );
    const vuelta = jugar(dos, { tipo: 'alternar-empaquetado' }, { tipo: 'alternar-empaquetado' });
    expect(vuelta.texto).toBe(
      'Sin `packed` vuelve el relleno, y `S` pasa de 13 a 24 bytes. Ningún miembro queda desalineado.',
    );
    expect(vuelta.estado.agregado).toEqual(dos.agregado);
    expect(jugar(HUECOS, { tipo: 'alternar-empaquetado' }).texto).toContain('Queda 1 miembro desalineado.');
  });

  it.each<[string, readonly Miembro[], string]>([
    [
      'un alignas',
      [m('a', 'char'), m('b', 'char', { alinear: 8 })],
      'Con `packed` quedan 14 bytes de relleno (el que pide un `alignas`), y `S` sigue ocupando 16 bytes. Ningún miembro queda desalineado.',
    ],
    [
      'un campo de cero bits',
      [m('a', 'char'), m('corte', 'int', { bits: 0, anonimo: true }), m('b', 'char')],
      'Con `packed` quedan 3 bytes de relleno (el de un campo de cero bits), y `S` sigue ocupando 5 bytes. Ningún miembro queda desalineado.',
    ],
    [
      'un byte a medias',
      [m('a', 'char'), m('b', 'int', { bits: 7 })],
      'Con `packed` queda 1 bit de relleno (lo que falta para acabar el último byte), y `S` pasa de 4 a 2 bytes. Ningún miembro queda desalineado.',
    ],
    [
      'lo que hay dentro de un miembro',
      [m('a', 'char'), m('b', 'Punto')],
      'Con `packed` quedan 7 bytes de relleno (el que ya había dentro de sus miembros), y `S` pasa de 24 a 17 bytes. Queda 1 miembro desalineado.',
    ],
  ])('empaquetar no quita %s, y lo dice', (_, miembros, dicho) => {
    const punto: Agregado = {
      nombre: 'Punto',
      clase: 'struct',
      miembros: [m('x', 'double'), m('c', 'char')],
    };
    const conTipos = { ...conMiembros(...miembros), tipos: [punto] };
    expect(jugar(conTipos, { tipo: 'alternar-empaquetado' }).texto).toBe(dicho);
  });

  it('si no había relleno, quitar `packed` no lo devuelve', () => {
    const iguales = conMiembros(m('a', 'double'), m('b', 'double'));
    const vuelta = jugar(iguales, { tipo: 'alternar-empaquetado' }, { tipo: 'alternar-empaquetado' });
    expect(vuelta.texto).toBe(
      'Sin `packed` no aparece más relleno, y `S` sigue ocupando 16 bytes. Ningún miembro queda desalineado.',
    );
  });

  it('con un miembro flexible no hay array que valga', () => {
    const flexible: Agregado = {
      nombre: 'S',
      clase: 'struct',
      miembros: [m('n', 'int'), m('resto', 'char', { flexible: true })],
    };
    const cambia: AccionDeStruct = { tipo: 'cambiar-declaracion', agregado: flexible };
    const { estado } = jugar(HUECOS, cambia);
    expect(estado.elementosEnArray).toBe(1);
    expect(motorDeStruct.piezas(estado)).toEqual(['codigo', 'regla']);
    expect(motorDeStruct.piezas(iniciar(HUECOS))).toEqual(['codigo', 'regla', 'array']);
    expect(examinar(estado, 'array')).toBeNull();
    expect(examinar(estado, 'linea/0')).toBeNull();
    expect(jugar(HUECOS, cambia, { tipo: 'cambiar-elementos', cuantos: 2 }).texto).toBe(
      'C no deja hacer un array con una struct que acaba en un miembro flexible: no se sabría dónde empieza la siguiente.',
    );
  });

  it('dice quién pide cada alineación: el tipo, un `alignas` o la struct entera', () => {
    const con = conMiembros(m('a', 'char'), m('b', 'char', { alinear: 8 }));
    const { texto, estado } = jugar(con, { tipo: 'colocar-siguiente' }, { tipo: 'colocar-siguiente' });
    expect(texto).toBe(
      '`b` lleva `alignas(8)` y solo puede empezar en un múltiplo de 8. Se saltan 7 bytes y ocupa el byte 8.',
    );
    expect(examinar(estado, 'miembro/b')?.explicacion).toBe(
      'Es de tipo `char`. Tiene que empezar en un múltiplo de 8 por su `alignas(8)`, y el primero libre queda 7 bytes más allá.',
    );
    const junta = jugar(con, { tipo: 'alternar-empaquetado' }).estado;
    expect(examinar(junta, 'regla')?.explicacion).toContain('Se alinea a 8, como el más exigente');
    const suelta = jugar(HUECOS, { tipo: 'alternar-empaquetado' }).estado;
    expect(examinar(suelta, 'regla')?.explicacion).toContain('Se alinea a 1, por ir empaquetada.');
    expect(examinar(suelta, 'miembro/b')?.explicacion).toBe(
      'Es de tipo `double`. Empieza en el primer sitio libre. Con `packed` le vale cualquiera. Queda desalineado: su tipo pide un múltiplo de 8.',
    );
  });

  it('a una unión también le puede sobrar sitio', () => {
    const union = (...miembros: Miembro[]): ConfiguracionDeStruct => ({
      ...HUECOS,
      agregado: { nombre: 'U', clase: 'union', miembros },
    });
    const sobra = union(m('a', 'double'), m('b', 'int', { cuantos: 3 }));
    const pasos = Array.from({ length: 3 }, (): AccionDeStruct => ({ tipo: 'colocar-siguiente' }));
    const { estado, texto } = jugar(sobra, ...pasos);
    expect(texto).toBe(
      '`U` mide 16 bytes: 12 bytes de su miembro mayor y 4 bytes de relleno para llegar a un múltiplo de 8.',
    );
    expect(examinar(estado, 'relleno-final')?.valor).toBe('Bytes 12 a 15: 4 bytes sin usar');
    expect(jugar(union(m('a', 'double'), m('b', 'int')), ...pasos).texto).toBe(
      '`U` mide 8 bytes, los que ocupa su miembro mayor.',
    );
  });

  it('un campo sin nombre es siempre la misma pieza, venga la declaración de donde venga', () => {
    const conBits = (...nombres: readonly string[]): Agregado => ({
      nombre: 'S',
      clase: 'struct',
      miembros: [m('n', 'int'), ...nombres.map((nombre) => m(nombre, 'int', { bits: 3, anonimo: true }))],
    });
    const cambiar = (agregado: Agregado): readonly string[] =>
      motorDeStruct
        .examinar(jugar(HUECOS, { tipo: 'cambiar-declaracion', agregado }).estado, 'regla')
        ?.partes.filter((id) => id.startsWith('miembro/')) ?? [];
    expect(cambiar(conBits('corte', 'otro'))).toEqual([
      'miembro/n',
      'miembro/sin-nombre-1',
      'miembro/sin-nombre-2',
    ]);
    expect(cambiar(conBits('m2'))).toEqual(['miembro/n', 'miembro/sin-nombre-1']);
    const { estado } = jugar(HUECOS, { tipo: 'cambiar-declaracion', agregado: conBits('corte', 'otro') });
    const nombres = ['miembro', 'codigo'].flatMap((clase) =>
      [1, 2].map((cual) => examinar(estado, `${clase}/sin-nombre-${cual}`)?.nombre),
    );
    expect(nombres).toEqual([
      'El campo sin nombre',
      'El campo sin nombre n.º 2',
      'Declaración del campo sin nombre',
      'Declaración del campo sin nombre n.º 2',
    ]);
    const vacio = reducir(estado, { tipo: 'volver-a-empezar' }).estado;
    expect(describir({ tipo: 'colocar-siguiente' }, vacio)).toBe('Colocar `n`');
    const uno = reducir(vacio, { tipo: 'colocar-siguiente' }).estado;
    expect(describir({ tipo: 'colocar-siguiente' }, uno)).toBe('Colocar el campo sin nombre');
    const ocupado: Agregado = {
      nombre: 'S',
      clase: 'struct',
      miembros: [m('sin_nombre_1', 'int'), m('m2', 'int', { bits: 3, anonimo: true })],
    };
    expect(cambiar(ocupado)).toEqual(['miembro/sin-nombre-1', 'miembro/sin-nombre-2']);
  });

  it('en una unión se pisan los miembros con nombre, que son en los que se puede escribir', () => {
    const { estado } = jugar(
      {
        ...HUECOS,
        agregado: {
          nombre: 'U',
          clase: 'union',
          miembros: [m('a', 'int'), m('b', 'char'), m('nadie', 'int', { bits: 4, anonimo: true })],
        },
      },
      { tipo: 'colocar-todo' },
    );
    expect(examinar(estado, 'miembro/a')?.relaciones).toEqual([
      {
        tipo: 'compite',
        hacia: 'miembro/b',
        explicacion: 'Usan los mismos bytes: escribir en `a` pisa lo que hubiera en `b`.',
      },
    ]);
    expect(examinar(estado, 'miembro/nadie')).toMatchObject({
      nombre: 'El campo sin nombre',
      relaciones: [],
    });
  });

  it('admite otra declaración si se puede compilar', () => {
    const otra: Agregado = { nombre: 'S', clase: 'struct', miembros: [m('n', 'long')] };
    const { estado, texto } = jugar(HUECOS, { tipo: 'cambiar-declaracion', agregado: otra });
    expect(estado.disposicion?.bytes).toBe(8);
    expect(estado.optimo.bytes).toBe(8);
    expect(texto).toBe('Con la declaración nueva, `S` pasa de 24 a 8 bytes.');
    const mala: Agregado = { nombre: 'S', clase: 'struct', miembros: [m('n', 'longaniza')] };
    const rechazada = jugar(HUECOS, { tipo: 'cambiar-declaracion', agregado: mala });
    expect(rechazada.estado).toEqual(iniciar(HUECOS));
    expect(rechazada.texto).toContain('longaniza');
  });

  it('cambia el largo del array dentro de lo que la mesa sabe enseñar', () => {
    const { estado, texto } = jugar(HUECOS, { tipo: 'cambiar-elementos', cuantos: 1000 });
    expect(estado.elementosEnArray).toBe(1000);
    expect(texto).toBe('Un array de 1000 elementos ocupa 23,4 KiB, repartidos en 375 líneas de caché.');
    for (const cuantos of [0, -1, 1.5, 10_000_001]) {
      expect(jugar(HUECOS, { tipo: 'cambiar-elementos', cuantos }).texto).toBe(
        'Un array de esta mesa tiene entre 1 y 10\u202f000\u202f000 elementos.',
      );
    }
    expect(jugar(HUECOS, { tipo: 'cambiar-elementos', cuantos: 10_000_000 }).estado.elementosEnArray).toBe(
      10_000_000,
    );
    expect(jugar(HUECOS, { tipo: 'cambiar-elementos', cuantos: 1 }).texto).toContain('1 línea de caché');
    expect(jugar(HUECOS, { tipo: 'cambiar-elementos', cuantos: 8 }).texto).toBe(
      'El array ya tiene 8 elementos.',
    );
  });
});

describe('colocar de golpe, vaciar y seguir', () => {
  it('coloca todo lo que falta y se puede volver a empezar', () => {
    const todo = jugar(HUECOS, { tipo: 'colocar-siguiente' }, { tipo: 'colocar-todo' });
    expect(todo.texto).toBe('Todo colocado de una vez: `S` mide 24 bytes.');
    const paso = reducir(todo.estado, { tipo: 'volver-a-empezar' });
    expect(paso.estado).toEqual(iniciar(HUECOS));
    expect(paso.sucesos.map(narrar)[0]?.texto).toBe(
      'La regla queda vacía y `S` se coloca otra vez desde el byte 0.',
    );
    expect(jugar(HUECOS, { tipo: 'volver-a-empezar' }).texto).toBe('Todavía no hay nada colocado.');
    expect(jugar(HUECOS, { tipo: 'colocar-siguiente' }, { tipo: 'volver-a-empezar' }).estado).toEqual(
      iniciar(HUECOS),
    );
  });

  it('cuando ya está todo, no hace nada más', () => {
    for (const tipo of ['colocar-siguiente', 'colocar-todo'] as const) {
      const { estado, texto } = jugar(HUECOS, { tipo: 'colocar-todo' }, { tipo });
      expect(estado.disposicion?.bytes).toBe(24);
      expect(texto).toBe('Ya está todo colocado y el tamaño, redondeado.');
    }
  });

  it('describe cada acción antes de hacerla', () => {
    const estado = iniciar(HUECOS);
    const cerrado = jugar(HUECOS, { tipo: 'colocar-todo' }).estado;
    const dichas = [
      describir({ tipo: 'colocar-todo' }, estado),
      describir({ tipo: 'mover-miembro', desde: 1, hacia: 0 }, estado),
      describir({ tipo: 'mover-miembro', desde: 7, hacia: 0 }, estado),
      describir({ tipo: 'ordenar-optimo' }, estado),
      describir({ tipo: 'alternar-empaquetado' }, estado),
      describir({ tipo: 'alternar-empaquetado' }, jugar(HUECOS, { tipo: 'alternar-empaquetado' }).estado),
      describir({ tipo: 'cambiar-declaracion', agregado: HUECOS.agregado }, estado),
      describir({ tipo: 'cambiar-elementos', cuantos: 1 }, estado),
      describir({ tipo: 'volver-a-empezar' }, estado),
      describir({ tipo: 'colocar-siguiente' }, cerrado),
    ];
    expect(dichas).toEqual([
      'Colocar todo lo que falta',
      'Mover `b` al puesto 1',
      'Mover el miembro 8 al puesto 1',
      'Poner los miembros en el orden que menos ocupa',
      'Empaquetar con `packed`',
      'Quitar `packed`',
      'Cambiar la declaración de `S`',
      'Hacer el array de 1 elemento',
      'Vaciar la regla y colocar otra vez',
      'Seguir, aunque ya está todo colocado',
    ]);
  });
});

describe('las piezas', () => {
  const cpp: ConfiguracionDeStruct = {
    ...HUECOS,
    lenguaje: 'c++',
    tipos: [
      { nombre: 'Etiqueta', clase: 'struct', miembros: [] },
      { nombre: 'Base', clase: 'struct', miembros: [m('i', 'int'), m('c', 'char')] },
    ],
    agregado: {
      nombre: 'Hija',
      clase: 'struct',
      bases: ['Etiqueta', 'Base'],
      miembros: [m('otra', 'Etiqueta', { solapable: true }), m('v', 'short', { cuantos: 2 })],
      alinear: 16,
    },
  };

  it('abre bases, arrays y clases vacías hasta los escalares', () => {
    let estado = iniciar(cpp);
    const contado: string[] = [];
    for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
      contado.push(describir(accion, estado));
      const paso = reducir(estado, accion);
      contado.push(...paso.sucesos.map((suceso) => narrar(suceso).texto));
      ({ estado } = paso);
    }
    expect(contado).toMatchInlineSnapshot(`
      [
        "Colocar la clase base \`Etiqueta\`",
        "La clase base \`Etiqueta\` va al byte 0. No tiene datos, así que comparte el byte 0 con lo que haya allí y no gasta sitio.",
        "Colocar la clase base \`Base\`",
        "La clase base \`Base\` ocupa los bytes 0 a 7, porque hasta ahora nadie ha gastado sitio.",
        "Colocar \`otra\`",
        "\`otra\` va al byte 8. En 1 sitio anterior ya había otra clase vacía de su mismo tipo, y dos objetos del mismo tipo no pueden tener la misma dirección.",
        "Colocar \`v\`",
        "\`v\` va justo detrás, en los bytes 8 a 11.",
        "Redondear el tamaño",
        "\`Hija\` mide 16 bytes, con 4 bytes de relleno al final para llegar a un múltiplo de 16.",
      ]
    `);
    const ids = [
      'base/etiqueta',
      'base/base',
      'base/base/c',
      'relleno-final/base/base',
      'miembro/otra',
      'miembro/v',
      'miembro/v/1',
    ];
    expect(ids.map((id) => examinar(estado, id)?.valor)).toMatchInlineSnapshot(`
      [
        "Byte 0, sin ocupar nada",
        "Bytes 0 a 7: 8 bytes",
        "Byte 4: 1 byte",
        "Bytes 5 a 7: 3 bytes sin usar",
        "Byte 8, sin ocupar nada",
        "Bytes 8 a 11: 4 bytes",
        "Bytes 10 y 11: 2 bytes",
      ]
    `);
    expect(examinar(estado, 'regla')?.explicacion).toMatchInlineSnapshot(
      `"Ocupa 16 bytes. De ellos, 4 bytes son de relleno, y 3 bytes más ya venían dentro de sus miembros. Se alinea a 16 porque lo pide su declaración."`,
    );
  });

  it('lo que no existe en ese estado no se puede examinar', () => {
    const estado = iniciar(HUECOS);
    for (const id of ['relleno/miembro/b', 'relleno-final', 'linea/0', 'miembro/z', 'codigo/z', 'nada']) {
      expect(examinar(estado, id)).toBeNull();
    }
    expect(examinar(estado, 'miembro/b')?.valor).toBe('Sin colocar');
    expect(examinar(estado, 'array')?.valor).toBe('Sin medir');
    expect(examinar(estado, 'regla')?.valor).toBe('0 bytes, a medio colocar');
  });

  it('no enseña más de ocho líneas de caché', () => {
    const { estado } = jugar(HUECOS, { tipo: 'colocar-todo' }, { tipo: 'cambiar-elementos', cuantos: 100 });
    expect(examinar(estado, 'array')?.partes).toHaveLength(8);
    expect(examinar(estado, 'linea/7')).not.toBeNull();
    expect(examinar(estado, 'linea/8')).toBeNull();
  });

  it('un hueco del final que no existe no se puede examinar', () => {
    const { estado } = jugar(conMiembros(m('n', 'long')), { tipo: 'colocar-todo' });
    expect(examinar(estado, 'relleno-final')).toBeNull();
    expect(examinar(estado, 'regla')?.partes).toEqual(['miembro/n']);
  });

  it('un vacío colocado detrás de todo gasta su byte, y ahí no hay relleno', () => {
    const vacio = { solapable: true } as const;
    const { estado } = jugar(
      {
        ...conMiembros(m('c', 'char'), m('a', 'Etiqueta', vacio), m('b', 'Etiqueta', vacio)),
        lenguaje: 'c++',
        tipos: cpp.tipos,
      },
      { tipo: 'colocar-todo' },
    );
    expect(estado.disposicion?.bytes).toBe(2);
    expect(examinar(estado, 'regla')?.explicacion).toBe(
      'Ocupa 2 bytes. No tiene ni un bit de relleno. Se alinea a 1, como el más exigente de sus componentes.',
    );
  });

  const punto: Agregado = {
    nombre: 'Punto',
    clase: 'struct',
    miembros: [m('marca', 'char'), m('mi_y', 'short', { cuantos: 2 }), m('z', 'int')],
  };
  const caja: Agregado = {
    nombre: 'Caja',
    clase: 'struct',
    miembros: [m('esquinas', 'Punto', { cuantos: 2 }), m('color', 'char')],
  };
  it.each<readonly [string, ConfiguracionDeStruct, readonly AccionDeStruct[]]>([
    ['clase-a-medias', cpp, [{ tipo: 'colocar-siguiente' }, { tipo: 'colocar-siguiente' }]],
    ['clase', cpp, [{ tipo: 'colocar-todo' }]],
    [
      'cajas-dentro-de-cajas',
      {
        ...conMiembros(m('id', 'char'), m('caja', 'Caja'), m('resto', 'Punto', { flexible: true })),
        tipos: [punto, caja],
      },
      [{ tipo: 'colocar-todo' }],
    ],
    [
      'empaquetada-con-bits',
      {
        ...conMiembros(
          m('a', 'char'),
          m('b', 'unsigned', { bits: 5 }),
          m('hueco', 'unsigned', { bits: 3, anonimo: true }),
          m('c', 'int'),
          m('d', 'Punto'),
          m('e', 'double', { flexible: true }),
        ),
        tipos: [punto],
      },
      [{ tipo: 'alternar-empaquetado' }],
    ],
    [
      'union',
      {
        ...conMiembros(),
        tipos: [punto],
        agregado: {
          nombre: 'Trozo',
          clase: 'union',
          miembros: [m('p', 'Punto'), m('bits', 'unsigned', { bits: 11 }), m('v', 'float', { cuantos: 2 })],
        },
      },
      [{ tipo: 'colocar-todo' }],
    ],
  ])('se leen como se revisaron: %s', async (nombre, configuracion, acciones) => {
    const { estado } = jugar(configuracion, ...acciones);
    await expect(`${leerPiezas(motorDeStruct, estado).join('\n')}\n`).toMatchFileSnapshot(
      `_pruebas/piezas-${nombre}.txt`,
    );
  });
});

describe('las cantidades de uno', () => {
  const una = conMiembros(m('c', 'char'));

  it('se dicen en singular', () => {
    expect(jugar(una, { tipo: 'colocar-todo' }).texto).toBe('Todo colocado de una vez: `S` mide 1 byte.');
    expect(jugar(una, { tipo: 'alternar-empaquetado' }).texto).toContain('`S` sigue ocupando 1 byte.');
    expect(jugar(una, { tipo: 'colocar-siguiente' }, { tipo: 'colocar-siguiente' }).texto).toBe(
      '`S` mide 1 byte. Se alinea a 1, así que no hay nada que redondear.',
    );
    expect(jugar({ ...una, elementosEnArray: 1 }, { tipo: 'cambiar-elementos', cuantos: 1 }).texto).toBe(
      'El array ya tiene 1 elemento.',
    );
    expect(jugar(una, { tipo: 'cambiar-elementos', cuantos: 1 }).texto).toBe(
      'Un array de 1 elemento ocupa 1 byte, repartidos en 1 línea de caché.',
    );
  });
});

describe('las comprobaciones que hace la mesa en cada paso', () => {
  const VACIOS = 'dos objetos vacíos del mismo tipo nunca tienen la misma dirección';
  const TAMANO = 'el tamaño contiene a todos los componentes y es múltiplo de la alineación';
  const ALINEADOS =
    'cada componente empieza en un múltiplo de su alineación, y un campo de bits cabe en su unidad';
  const APARTE = 'en una struct, dos miembros nunca comparten un bit';

  const rotas = (estado: EstadoDeStruct): readonly string[] =>
    invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
  /** El estado final de una declaración, con unos componentes cambiados de sitio a mano. */
  const conCambios = (
    configuracion: ConfiguracionDeStruct,
    cambios: Readonly<Record<string, Partial<Colocacion>>>,
  ): EstadoDeStruct => {
    const { estado } = jugar(configuracion, { tipo: 'colocar-todo' });
    const colocados = estado.parcial.colocados.map((uno) => ({ ...uno, ...cambios[uno.componente] }));
    return { ...estado, parcial: { ...estado.parcial, colocados } };
  };
  const bueno = conCambios(HUECOS, {});

  it('no encuentran nada en un estado bueno, ni con los componentes en otro orden', () => {
    expect(rotas(bueno)).toEqual([]);
    const { parcial } = bueno;
    expect(rotas({ ...bueno, parcial: { ...parcial, colocados: parcial.colocados.toReversed() } })).toEqual(
      [],
    );
  });

  it('ven dos miembros que se pisan, aunque sea en parte, y en una unión lo permiten', () => {
    expect(rotas(conCambios(HUECOS, { b: { desde: 0 } }))).toEqual([APARTE]);
    const enParte = conCambios(HUECOS, { c: { desde: 120 } });
    expect(rotas(enParte)).toEqual([APARTE]);
    expect(rotas({ ...enParte, agregado: { ...enParte.agregado, clase: 'union' } })).toEqual([]);
  });

  it('algo que no ocupa nada puede estar donde haya otro', () => {
    const vacio: Partial<Colocacion> = { bits: 0, alineacion: 1 };
    expect(rotas(conCambios(HUECOS, { c: { ...vacio, desde: 72 } }))).toEqual([]);
    expect(rotas(conCambios(HUECOS, { a: { ...vacio, desde: 72 } }))).toEqual([]);
  });

  it('ven un miembro fuera de su alineación', () => {
    expect(rotas(conCambios(HUECOS, { b: { desde: 32 } }))).toEqual([ALINEADOS]);
  });

  it('ven un campo de bits a caballo entre dos unidades, salvo que vaya empaquetado', () => {
    const bits = conMiembros(m('a', 'char'), m('x', 'unsigned', { bits: 8 }), m('y', 'long'));
    const partido = conCambios(bits, { x: { desde: 28 } });
    expect(rotas(partido)).toEqual([ALINEADOS]);
    expect(rotas({ ...partido, agregado: { ...partido.agregado, empaquetado: true } })).toEqual([]);
    expect(rotas(conCambios(bits, { x: { desde: 24 } }))).toEqual([]);
    expect(rotas(conCambios(bits, { x: { desde: 32, bits: 0 } }))).toEqual([]);
  });

  it('ven un tamaño que no cuadra con lo que lleva dentro', () => {
    const { parcial, disposicion } = bueno;
    if (disposicion === null) throw new Error('tenía que estar cerrada');
    expect(rotas({ ...bueno, disposicion: { ...disposicion, bytes: 25 } })).toEqual([TAMANO]);
    expect(rotas({ ...bueno, disposicion: { ...disposicion, bytes: 16 } })).toEqual([TAMANO]);
    expect(rotas({ ...bueno, parcial: { ...parcial, bytes: 16 } })).toEqual([TAMANO]);
    const falta = { ...parcial, colocados: parcial.colocados.slice(1) };
    expect(rotas({ ...bueno, parcial: falta })).toEqual([TAMANO]);
    expect(rotas({ ...bueno, parcial: falta, disposicion: null })).toEqual([]);
    const [a] = parcial.colocados;
    if (a === undefined) throw new Error('tenía que haber algo colocado');
    const sobra = { ...parcial, colocados: [...parcial.colocados, { ...a, desde: 136 }] };
    expect(rotas({ ...bueno, parcial: sobra, disposicion: null })).toEqual([TAMANO]);
  });

  it('ven dos vacíos del mismo tipo en el mismo byte', () => {
    const conVacios = (...vacios: readonly (readonly [string, number])[]): EstadoDeStruct => ({
      ...bueno,
      parcial: { ...bueno.parcial, vacios: vacios.map(([tipo, desde]) => ({ tipo, desde })) },
    });
    expect(rotas(conVacios(['E', 0], ['F', 0], ['E', 1]))).toEqual([]);
    expect(rotas(conVacios(['E', 0], ['F', 0], ['E', 0]))).toEqual([VACIOS]);
  });
});
