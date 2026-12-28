import { describe, expect, it } from 'vitest';
import { decirProducto, motor, puertasDe, type Accion, type Configuracion, type Estado } from './motor.ts';

const MAYORIA: Configuracion = { entradas: ['a', 'b', 'c'], columna: [0, 0, 0, 1, 0, 1, 1, 1] };

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

describe('decirProducto', () => {
  it.each([
    ['101', '`a` Y NO `b` Y `c`'],
    ['--0', 'NO `c`'],
    ['---', 'siempre 1'],
  ])('%s se lee %s', (producto, texto) => {
    expect(decirProducto(['a', 'b', 'c'], producto)).toBe(texto);
  });
});

/** Lo que se lee en cada paso, con las piezas que se señalan. */
function contadoConPiezas(configuracion: Configuracion): readonly (readonly [string, readonly string[]])[] {
  const contado: (readonly [string, readonly string[]])[] = [];
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    for (const suceso of paso.sucesos) {
      const { texto, piezas = [] } = motor.narrar(suceso);
      contado.push([texto, piezas]);
    }
    estado = paso.estado;
  }
  return contado;
}

const sigue = (configuracion: Configuracion, veces: number): Estado =>
  hacer(motor.iniciar(configuracion), ...Array.from({ length: veces }, () => ({ tipo: 'sigue' }) as const));

/** Vale lo mismo que `a`, así que sus cuatro parejas acaban en un solo producto. */
const SOLO_LA_A: Configuracion = { entradas: ['a', 'b', 'c'], columna: [0, 0, 0, 0, 1, 1, 1, 1] };

describe('de la tabla al circuito', () => {
  it('la mayoría de tres se cuenta paso a paso, y cada paso señala lo que ha cambiado', () => {
    expect(contadoConPiezas(MAYORIA)).toEqual([
      [
        'La tabla da 1 en 4 filas, así que la receta pide 4 productos, uno por fila.',
        ['producto-011', 'producto-101', 'producto-110', 'producto-111'],
      ],
      [
        'NO `a` Y `b` Y `c` y `a` Y `b` Y `c` solo se diferencian en `a`. Juntos son `b` Y `c`, que no la mira.',
        ['producto-011', 'producto-111', 'producto-x11'],
      ],
      [
        '`a` Y NO `b` Y `c` y `a` Y `b` Y `c` solo se diferencian en `b`. Juntos son `a` Y `c`, que no la mira.',
        ['producto-101', 'producto-1x1'],
      ],
      [
        '`a` Y `b` Y NO `c` y `a` Y `b` Y `c` solo se diferencian en `c`. Juntos son `a` Y `b`, que no la mira.',
        ['producto-110', 'producto-11x'],
      ],
      [
        'Ya no se puede juntar nada más. Con 3 productos se cubren todas las filas que dan 1.',
        ['producto-011', 'producto-101', 'producto-110', 'producto-111'],
      ],
      ['El circuito tiene 6 puertas. Con la receta sin simplificar serían 20.', ['circuito']],
    ]);
  });

  it('si varias parejas dan el mismo producto, se juntan todas a la vez', () => {
    expect(contadoConPiezas(SOLO_LA_A).at(5)?.[0]).toBe(
      '`a` Y NO `b` y `a` Y `b` solo se diferencian en `b`. Juntos son `a`, que no la mira. En ese producto caben también `a` Y NO `c` y `a` Y `c`.',
    );
    const juntados = sigue(SOLO_LA_A, 6);
    for (const id of ['producto-10x', 'producto-11x', 'producto-1x0', 'producto-1x1'])
      expect(motor.examinar(juntados, id)?.explicacion).toBe(
        'Ya se ha juntado con otro, y lo que cubría lo cubre también el producto nuevo.',
      );
    expect(motor.piezas(sigue(SOLO_LA_A, 7))).toEqual(['tabla', 'producto-1xx']);
  });

  it('un producto que no encaja con ninguno sigue a la vista mientras se juntan los demás', () => {
    const conUnoSuelto: Configuracion = { ...SOLO_LA_A, columna: [0, 1, 0, 0, 1, 1, 1, 1] };
    expect(motor.piezas(sigue(conUnoSuelto, 7))).toEqual([
      'tabla',
      'producto-x01',
      'producto-10x',
      'producto-1x0',
      'producto-1x1',
      'producto-11x',
      'producto-1xx',
    ]);
  });

  it('con cuatro entradas hay tres vueltas, y lo que se quedó suelto en la segunda sigue ahí en la tercera', () => {
    const casiSoloLaA: Configuracion = {
      entradas: ['a', 'b', 'c', 'd'],
      columna: [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
    };
    const juntarLasDosUltimas = contadoConPiezas(casiSoloLaA).at(-3);
    expect(juntarLasDosUltimas?.[0]).toBe(
      '`a` Y NO `b` y `a` Y `b` solo se diferencian en `b`. Juntos son `a`, que no la mira. En ese producto caben también `a` Y NO `c`, `a` Y NO `d`, `a` Y `d` y `a` Y `c`.',
    );
    const enLaTercera = sigue(casiSoloLaA, 21);
    expect(motor.piezas(enLaTercera)).toEqual([
      'tabla',
      'producto-x000',
      ...['10xx', '1x0x', '1xx0', '1xx1', '1x1x', '11xx'].map((patron) => `producto-${patron}`),
      'producto-1xxx',
    ]);
    expect(motor.examinar(enLaTercera, 'producto-x000')?.explicacion).toBe('Vale 1 en 2 filas de la tabla.');
    expect(motor.examinar(enLaTercera, 'tabla')?.valor).toBe('9 de 16 filas dan 1');
    expect(motor.examinar(enLaTercera, 'tabla/fila-12')?.nombre).toBe('Fila 12');
  });

  it('se queda con los que bastan, aunque sobren otros que tampoco se podían juntar', () => {
    const seis: Configuracion = { entradas: ['a', 'b', 'c'], columna: [1, 1, 1, 0, 0, 1, 1, 1] };
    const contado = contadoConPiezas(seis);
    expect(contado.at(-2)?.[0]).toBe(
      'Ya no se puede juntar nada más. Con 3 productos se cubren todas las filas que dan 1.',
    );
    const elegido = sigue(seis, contado.length - 1);
    expect(elegido.fase).toBe('elegidos');
    expect(motor.piezas(elegido)).toEqual(['tabla', 'producto-x01', 'producto-0x0', 'producto-11x']);
    expect(motor.piezas(sigue(seis, contado.length))).toEqual([...motor.piezas(elegido), 'circuito']);
  });

  it.each<readonly [string, Configuracion, readonly string[]]>([
    [
      'ningún uno',
      { entradas: ['a'], columna: [0, 0] },
      [
        'La tabla no da 1 en ninguna fila, así que no hay productos.',
        'No hay nada que juntar ni nada que cubrir.',
        'El circuito tiene 0 puertas. Con la receta sin simplificar serían 0.',
      ],
    ],
    [
      'un uno solo',
      { entradas: ['a', 'b'], columna: [0, 0, 0, 1] },
      [
        'La tabla da 1 en 1 fila, así que la receta pide 1 producto.',
        'Ya no se puede juntar nada más. Con 1 producto se cubren todas las filas que dan 1.',
        'El circuito tiene 2 puertas. Con la receta sin simplificar serían 2.',
      ],
    ],
    [
      'todo unos',
      { entradas: ['a'], columna: [1, 1] },
      [
        'La tabla da 1 en 2 filas, así que la receta pide 2 productos, uno por fila.',
        'NO `a` y `a` solo se diferencian en `a`. Juntos valen siempre 1, sin mirar ninguna entrada.',
        'Ya no se puede juntar nada más. Con 1 producto se cubren todas las filas que dan 1.',
        'El circuito tiene 1 puerta. Con la receta sin simplificar serían 3.',
      ],
    ],
  ])('una tabla con %s', (_, configuracion, textos) => {
    expect(contadoConPiezas(configuracion).map(([texto]) => texto)).toEqual(textos);
  });

  it('simplificar no puede dar nunca más puertas que la receta', () => {
    for (let numero = 0; numero < 256; numero += 1) {
      const columna = Array.from({ length: 8 }, (_, fila) => (numero >> fila) & 1);
      const { receta, simplificado } = puertasDe(motor.iniciar({ entradas: ['a', 'b', 'c'], columna }));
      expect(simplificado).toBeLessThanOrEqual(receta);
    }
  });

  it('cada botón dice lo que va a pasar', () => {
    const queHace = (veces: number): string => motor.describir({ tipo: 'sigue' }, sigue(MAYORIA, veces));
    expect([0, 1, 4, 5, 6].map(queHace)).toEqual([
      'Escribe un producto por cada fila que da 1',
      'Busca dos productos que se puedan juntar',
      'Busca dos productos que se puedan juntar',
      'Monta el circuito con NAND',
      'Intenta seguir, con el circuito ya montado',
    ]);
    expect(motor.describir({ tipo: 'marca', fila: 3 }, sigue(MAYORIA, 0))).toBe('Cambia lo que da la fila 3');
  });
});

describe('lo que se lee al tocar cada pieza', () => {
  it('la tabla dice cuántos unos tiene', () => {
    expect(motor.examinar(motor.iniciar({ entradas: ['a'], columna: [0, 1] }), 'tabla')).toEqual({
      id: 'tabla',
      padre: null,
      nombre: 'Tabla de verdad',
      valor: '1 de 2 filas dan 1',
      explicacion: 'Es lo único que se le pide al circuito. Toca una fila para cambiar lo que da.',
      partes: ['tabla/fila-0', 'tabla/fila-1'],
      relaciones: [],
    });
    expect(motor.examinar(motor.iniciar(MAYORIA), 'tabla')?.valor).toBe('4 de 8 filas dan 1');
  });

  it('una fila dice con qué entradas da lo que da', () => {
    expect(motor.examinar(motor.iniciar(MAYORIA), 'tabla/fila-5')).toEqual({
      id: 'tabla/fila-5',
      padre: 'tabla',
      nombre: 'Fila 5',
      valor: '1',
      explicacion: 'Lo que tiene que dar el circuito con `a` = 1, `b` = 0, `c` = 1.',
      partes: [],
      relaciones: [],
    });
  });

  it('un producto señala las filas que cubre', () => {
    const estado = sigue(MAYORIA, 2);
    const relacion = (hacia: string) => ({
      tipo: 'describe',
      hacia,
      explicacion: 'En esta fila las entradas son justo las que pide.',
    });
    expect(motor.examinar(estado, 'producto-x11')).toEqual({
      id: 'producto-x11',
      padre: null,
      nombre: 'Producto ·11',
      valor: '`b` Y `c`',
      explicacion: 'Vale 1 en 2 filas de la tabla.',
      partes: [],
      relaciones: [relacion('tabla/fila-3'), relacion('tabla/fila-7')],
    });
    expect(motor.examinar(estado, 'producto-101')).toMatchObject({
      nombre: 'Producto 101',
      valor: '`a` Y NO `b` Y `c`',
      explicacion: 'Vale 1 en una fila de la tabla.',
      relaciones: [relacion('tabla/fila-5')],
    });
  });

  it('el circuito solo se puede tocar cuando está montado', () => {
    expect(motor.examinar(sigue(MAYORIA, 5), 'circuito')).toBeNull();
    expect(motor.examinar(sigue(MAYORIA, 6), 'circuito')).toEqual({
      id: 'circuito',
      padre: null,
      nombre: 'Circuito',
      valor: '6 puertas',
      explicacion: 'Los productos elegidos, hechos con inversores y NAND de dos entradas.',
      cifras: [{ nombre: 'Puertas con la receta sin simplificar', valor: '20', categoria: 'ilustracion' }],
      partes: [],
      relaciones: [],
    });
    expect(motor.examinar(sigue({ entradas: ['a'], columna: [1, 1] }, 4), 'circuito')?.valor).toBe(
      '1 puerta',
    );
  });

  it.each(['tabla/fila-8', 'tabla/fila-1b', 'otra-tabla/fila-1', 'producto-011'])('%s no está', (id) => {
    expect(motor.examinar(motor.iniciar(MAYORIA), id)).toBeNull();
  });
});

describe('lo que puede tocar el lector', () => {
  it.each([
    [0, 1, [1, 0, 0, 1, 0, 1, 1, 1]],
    [7, 0, [0, 0, 0, 1, 0, 1, 1, 0]],
  ])('cambiar la fila %i, que pasa a dar %i, vuelve a empezar', (fila, bit, columna) => {
    const paso = motor.reducir(sigue(MAYORIA, 6), { tipo: 'marca', fila });
    expect(paso.estado).toEqual(motor.iniciar({ ...MAYORIA, columna }));
    expect(motor.piezas(paso.estado)).toEqual(['tabla']);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      {
        texto: `La fila ${String(fila)} da ahora un ${String(bit)}. Hay que volver a empezar, porque la función es otra.`,
        piezas: ['tabla', 'producto-x11', 'producto-1x1', 'producto-11x', 'circuito'],
      },
    ]);
  });

  it.each([-1, 8, 1.5])('la fila %d no existe y se rechaza', (fila) => {
    const estado = motor.iniciar(MAYORIA);
    const paso = motor.reducir(estado, { tipo: 'marca', fila });
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      { texto: 'La tabla no tiene esa fila.' },
    ]);
  });

  it('con el circuito montado no se puede seguir', () => {
    const montado = sigue(MAYORIA, 6);
    const paso = motor.reducir(montado, { tipo: 'sigue' });
    expect(motor.siguiente(montado)).toBeNull();
    expect(paso.estado).toBe(montado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'El circuito ya está montado. Cambia una fila de la tabla para hacer otro.',
    ]);
  });
});
