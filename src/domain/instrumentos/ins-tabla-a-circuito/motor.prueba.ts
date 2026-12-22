import { describe, expect, it } from 'vitest';
import { decirProducto, motor, puertasDe, type Accion, type Configuracion, type Estado } from './motor.ts';

const MAYORIA: Configuracion = { entradas: ['a', 'b', 'c'], columna: [0, 0, 0, 1, 0, 1, 1, 1] };

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

function historia(configuracion: Configuracion): readonly [Estado, readonly string[]] {
  let estado = motor.iniciar(configuracion);
  const contado: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    contado.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return [estado, contado];
}

describe('decirProducto', () => {
  it.each([
    ['101', '`a` Y NO `b` Y `c`'],
    ['--0', 'NO `c`'],
    ['---', 'siempre 1'],
  ])('%s se lee %s', (producto, texto) => {
    expect(decirProducto(['a', 'b', 'c'], producto)).toBe(texto);
  });
});

describe('de la tabla al circuito', () => {
  it('la mayoría de tres se cuenta paso a paso', () => {
    const [final, contado] = historia(MAYORIA);
    expect(contado).toEqual([
      'La tabla da 1 en 4 filas, así que la receta pide 4 productos, uno por fila.',
      'NO `a` Y `b` Y `c` y `a` Y `b` Y `c` solo se diferencian en `a`. Juntos son `b` Y `c`, que no la mira.',
      '`a` Y NO `b` Y `c` y `a` Y `b` Y `c` solo se diferencian en `b`. Juntos son `a` Y `c`, que no la mira.',
      '`a` Y `b` Y NO `c` y `a` Y `b` Y `c` solo se diferencian en `c`. Juntos son `a` Y `b`, que no la mira.',
      'Ya no se puede juntar nada más. Con 3 productos se cubren todas las filas que dan 1.',
      expect.stringMatching(/^El circuito tiene \d+ puertas\. Con la receta sin simplificar serían \d+\.$/u),
    ]);
    expect(final.elegidos).toEqual(['-11', '1-1', '11-']);
  });

  it('simplificar no puede dar nunca más puertas que la receta', () => {
    for (let numero = 0; numero < 256; numero += 1) {
      const columna = Array.from({ length: 8 }, (_, fila) => (numero >> fila) & 1);
      const [final] = historia({ entradas: ['a', 'b', 'c'], columna });
      const { receta, simplificado } = puertasDe(final);
      expect(simplificado).toBeLessThanOrEqual(receta);
    }
  });

  it('una tabla sin unos no necesita ninguna puerta', () => {
    const [final, contado] = historia({ entradas: ['a', 'b'], columna: [0, 0, 0, 0] });
    expect(puertasDe(final).simplificado).toBe(0);
    expect(contado.at(0)).toBe('La tabla no da 1 en ninguna fila, así que no hay productos.');
  });
});

describe('lo que puede tocar el lector', () => {
  it('cambiar una fila vuelve a empezar con la tabla nueva', () => {
    const [final] = historia(MAYORIA);
    expect(hacer(final, { tipo: 'marca', fila: 0 })).toMatchObject({
      columna: [1, 0, 0, 1, 0, 1, 1, 1],
      fase: 'tabla',
    });
  });

  it('una fila que no existe se rechaza', () => {
    const estado = motor.iniciar(MAYORIA);
    const paso = motor.reducir(estado, { tipo: 'marca', fila: 8 });
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual(['La tabla no tiene esa fila.']);
  });
});
