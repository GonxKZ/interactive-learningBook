import { describe, expect, it } from 'vitest';
import { leerMesa } from '../comun/_pruebas/lectura.ts';
import type { Agregado, Miembro } from '../comun/declaracion.ts';
import { escenariosDeStruct } from './escenarios.ts';
import { mesaDeStruct } from './mesa.ts';
import { motorDeStruct } from './motor.ts';
import type { AccionDeStruct, ConfiguracionDeStruct, EstadoDeStruct } from './motor.ts';

const { iniciar, reducir, narrar, describir, examinar, siguiente } = motorDeStruct;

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
});
