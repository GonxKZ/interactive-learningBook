import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Accion } from './sucesos.ts';
import { LENGUAJES } from './tipos.ts';
import type { Configuracion, Lenguaje } from './tipos.ts';

const PASO: Accion = { tipo: 'paso' };

/** Lo que se cuenta de un lenguaje en cada momento, sin lo que dice el compilador. */
function loQueSeCuenta(configuracion: Configuracion, lenguaje: Lenguaje): readonly string[] {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    for (const suceso of paso.sucesos) {
      if ('lenguaje' in suceso && suceso.lenguaje === lenguaje) {
        textos.push(motor.narrar(suceso).texto.replace(/ Dice «[^»]*»\./u, ''));
      }
    }
  }
  return textos;
}

const primera = (pide: Configuracion['pide']): string =>
  motor
    .reducir(motor.iniciar({ pide, tipo: 'moneda', empatan: false }), PASO)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('al escribirla', () => {
  it.each([
    ['nada', 'En ninguno dice qué le hace falta a `T`.'],
    ['comparar', 'Pide a `T` que se compare, y se calla que también lo muestra.'],
    ['mostrar', 'Pide a `T` que se muestre, y se calla que también lo compara.'],
    ['las-dos', 'Pide a `T` que se compare y se muestre, sin callarse ninguna de las dos cosas.'],
  ] as const)('dice lo que pide y lo que se calla: %s', (pide, frase) => {
    expect(primera(pide)).toContain(frase);
  });
});

describe('cuando va bien', () => {
  const bien: Configuracion = { pide: 'las-dos', tipo: 'moneda', empatan: true };

  it.each<[Lenguaje, readonly string[]]>([
    [
      'cpp',
      [
        'GCC lee la plantilla sin restricciones. Deja `>` y `mostrar` para cuando alguien la use, porque dependen de lo que sea `T`.',
        'GCC hace una copia de la función con `Moneda` en el sitio de `T`, la compila y no echa nada en falta.',
        'Se ejecuta la plantilla sin restricciones. Empatan: la función muestra un 7, y el programa escribe el resultado, otro 7.',
      ],
    ],
    [
      'rust',
      [
        '`rustc` repasa la función de Rust. Todo lo que hace con `T` está pedido, así que la acepta sin saber quién la va a usar.',
        '`rustc` busca dónde declara `Moneda` que cumple `PartialOrd` y `Mostrable`. Lo encuentra, y no vuelve a repasar la función.',
        'Se ejecuta la función de Rust. Empatan: la función muestra un 7, y el programa escribe el resultado, otro 7.',
      ],
    ],
    [
      'python',
      [
        'Python traduce la función a bytecode. Solo mira que esté bien escrita.',
        'Python no mira con qué se usa la función hasta que la ejecuta.',
        'Se ejecuta la función de Python. Empatan: la función muestra un 7, y el programa escribe el resultado, otro 7.',
      ],
    ],
  ])('%s', (lenguaje, textos) => {
    expect(loQueSeCuenta(bien, lenguaje)).toEqual(textos);
  });

  it('TypeScript y los conceptos se conforman con que el tipo lo tenga', () => {
    expect(loQueSeCuenta(bien, 'typescript')[1]).toBe(
      '`tsc` mira si `Moneda` tiene `comparar` y `mostrar`. Los tiene, y le basta: nadie ha tenido que declararlo.',
    );
    expect(loQueSeCuenta(bien, 'conceptos')[1]).toBe(
      '`Moneda` cumple `Comparable` y `Mostrable`. GCC hace una copia de la función con `Moneda` en el sitio de `T`, la compila y no echa nada en falta.',
    );
    expect(loQueSeCuenta({ ...bien, pide: 'nada' }, 'conceptos')[1]).toBe(
      'GCC hace una copia de la función con `Moneda` en el sitio de `T`, la compila y no echa nada en falta.',
    );
  });

  it('dice «lo» si solo hay una cosa que mirar, y si no hay ninguna, lo dice', () => {
    const comparar: Configuracion = { pide: 'comparar', tipo: 'moneda', empatan: true };
    expect(loQueSeCuenta(comparar, 'typescript')[1]).toBe(
      '`tsc` mira si `Moneda` tiene `comparar`. Lo tiene, y le basta: nadie ha tenido que declararlo.',
    );
    expect(loQueSeCuenta({ ...comparar, pide: 'nada' }, 'typescript')[1]).toBe(
      '`tsc` no tiene nada que mirar en la llamada, porque la función no pide nada a `T`.',
    );
  });

  it('avisa de lo que falta aunque no se haya notado', () => {
    expect(loQueSeCuenta({ pide: 'nada', tipo: 'carta', empatan: false }, 'python')[2]).toBe(
      'Se ejecuta la función de Python. Sale un 9. A `Carta` le falta `mostrar`, pero no han empatado y esa línea no se ha ejecutado.',
    );
  });
});

describe('cuando se queja', () => {
  const carta: Configuracion = { pide: 'comparar', tipo: 'carta', empatan: false };
  const ultima = (configuracion: Configuracion, lenguaje: Lenguaje) =>
    loQueSeCuenta(configuracion, lenguaje).at(-1);

  it('al compilarla, por usar lo que no ha pedido', () => {
    expect(ultima(carta, 'rust')).toBe(
      '`rustc` no acepta la función de Rust: usa `mostrar` sin haberlo pedido. Señala `a.mostrar();`, y todavía no la ha usado nadie.',
    );
    expect(ultima({ ...carta, pide: 'nada' }, 'java')).toBe(
      '`javac` no acepta la función de Java: usa `compareTo` y `mostrar` sin haberlo pedido. Señala `if (a.compareTo(b) > 0) return a;`, `if (b.compareTo(a) > 0) return b;` y `a.mostrar();`, y todavía no la ha usado nadie.',
    );
  });

  it('el concepto que se calla algo no avisa, y luego señala dentro', () => {
    expect(loQueSeCuenta(carta, 'conceptos')).toEqual([
      'GCC lee la plantilla con conceptos. Deja `>` y `mostrar` para cuando alguien la use, porque dependen de lo que sea `T`. No avisa de que `mostrar` se usa sin pedirlo.',
      'GCC hace una copia de la función con `Carta` en el sitio de `T` y al compilarla no encuentra `mostrar`. Señala `a.mostrar();`, dentro de la función. `Carta` cumplía `Comparable`, que era todo lo que se pedía. Estos dos no empatan y esa línea no se ejecutaría, pero tiene que compilar igual.',
    ]);
  });

  it('la plantilla sin restricciones no habla de lo que se pedía', () => {
    expect(ultima({ ...carta, empatan: true }, 'cpp')).toBe(
      'GCC hace una copia de la función con `Carta` en el sitio de `T` y al compilarla no encuentra `mostrar`. Señala `a.mostrar();`, dentro de la función.',
    );
  });

  it('en la llamada, dice si no lo tiene o si no lo ha declarado', () => {
    const todo: Configuracion = { ...carta, pide: 'las-dos' };
    expect(loQueSeCuenta(todo, 'typescript')[1]).toBe(
      '`Carta` no tiene `mostrar`, y la función lo pide. `tsc` no entra en la función: señala la línea que la usa, `mayor(new Carta(7), new Carta(9))`. Aun así, el programa se puede ejecutar.',
    );
    expect(ultima(todo, 'rust')).toContain('`Carta` no es `Mostrable`. `rustc` no entra en la función');
    expect(ultima({ ...todo, tipo: 'sello' }, 'java')).toContain(
      '`Sello` tiene `mostrar`, pero en ningún sitio pone que sea `Mostrable`. `javac` no entra',
    );
  });

  it('Python se queja en la línea a la que llega', () => {
    expect(ultima({ ...carta, empatan: true }, 'python')).toBe(
      'Han empatado, y Python llega a `a.mostrar()`. `Carta` no tiene ningún `mostrar`.',
    );
    expect(ultima({ ...carta, tipo: 'punto' }, 'python')).toBe(
      'Python llega a `if a > b: return a` y no sabe comparar dos puntos.',
    );
  });

  it('TypeScript se queja una vez, y el programa se ejecuta sin saberlo', () => {
    expect(loQueSeCuenta(carta, 'typescript')).toEqual([
      '`tsc` no acepta la función de TypeScript: usa `mostrar` sin haberlo pedido. Señala `a.mostrar();`, y todavía no la ha usado nadie. Aun así, el programa se puede ejecutar.',
      '`tsc` mira si `Carta` tiene `comparar`. Lo tiene, y le basta: nadie ha tenido que declararlo.',
      'Node quita los tipos y ejecuta la función de TypeScript, sin saber que `tsc` se ha quejado. Sale un 9. A `Carta` le falta `mostrar`, pero no han empatado y esa línea no se ha ejecutado.',
    ]);
    expect(ultima({ ...carta, pide: 'nada', tipo: 'moneda', empatan: true }, 'typescript')).toBe(
      'Node quita los tipos y ejecuta la función de TypeScript, sin saber que `tsc` se ha quejado. Empatan: la función muestra un 7, y el programa escribe el resultado, otro 7.',
    );
  });

  it('y si falla al ejecutarse, ya se había avisado', () => {
    expect(ultima({ ...carta, empatan: true }, 'typescript')).toBe(
      'Han empatado, y Node llega a `a.mostrar();`. `Carta` no tiene ningún `mostrar`. `tsc` ya había avisado.',
    );
    expect(loQueSeCuenta({ ...carta, tipo: 'punto' }, 'typescript').slice(1)).toEqual([
      '`Punto` no tiene `comparar`, y la función lo pide. `tsc` no entra en la función: señala la línea que la usa, `mayor(new Punto(7), new Punto(9))`.',
      'Node llega a `if (a.comparar(b) > 0) return a;`. `Punto` no tiene ningún `comparar`. `tsc` ya había avisado.',
    ]);
  });

  it('dice lo que ha dicho cada uno con su mensaje', () => {
    const dichos = (configuracion: Configuracion): readonly string[] => {
      let estado = motor.iniciar(configuracion);
      const textos: string[] = [];
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        const paso = motor.reducir(estado, accion);
        ({ estado } = paso);
        for (const suceso of paso.sucesos) {
          if (suceso.tipo === 'se-queja' && suceso.lenguaje === 'typescript') {
            textos.push(/«.*»/u.exec(motor.narrar(suceso).texto)?.[0] ?? '');
          }
        }
      }
      return textos;
    };
    expect(dichos({ ...carta, tipo: 'punto' })).toEqual([
      "«error TS2339: Property 'mostrar' does not exist on type 'T'»",
      "«error TS2345: Argument of type 'Punto' is not assignable to parameter of type 'Comparable<Punto>'»",
      '«TypeError: a.comparar is not a function»',
    ]);
    expect(dichos({ pide: 'mostrar', tipo: 'carta', empatan: true })[1]).toContain("type 'Mostrable'»");
  });
});

describe('cómo se llama cada acción', () => {
  const describe_ = (configuracion: Configuracion, previas: readonly Accion[], accion: Accion): string => {
    let estado = motor.iniciar(configuracion);
    for (const previa of previas) ({ estado } = motor.reducir(estado, previa));
    return motor.describir(accion, estado);
  };
  const bien: Configuracion = { pide: 'las-dos', tipo: 'moneda', empatan: true };
  const MOMENTO: Accion = { tipo: 'momento' };

  it.each([
    [0, 'Se escribe la función en los seis lenguajes', 'Se escribe la función en los seis lenguajes'],
    [1, 'GCC compila la plantilla sin restricciones', 'La compilan todos los que faltan'],
    [2, 'Se usa la plantilla sin restricciones con `Moneda`', 'La usan todos los que faltan'],
    [3, 'Se ejecuta la plantilla sin restricciones', 'La ejecutan todos los que faltan'],
  ])('en el momento %i', (cuantos, paso, momento) => {
    const previas = Array.from({ length: cuantos }, () => MOMENTO);
    expect(describe_(bien, previas, PASO)).toBe(paso);
    expect(describe_(bien, previas, MOMENTO)).toBe(momento);
  });

  it('dice lo que va a cambiar el lector', () => {
    expect(describe_(bien, [], { tipo: 'pedir', pide: 'nada' })).toBe('La función pide nada a `T`');
    expect(describe_(bien, [], { tipo: 'usar', con: 'sello', empatan: false })).toBe(
      'Se usa con dos sellos distintos',
    );
    expect(describe_(bien, [], { tipo: 'usar', con: 'carta', empatan: true })).toBe(
      'Se usa con dos cartas que empatan',
    );
  });

  it('y lo cuenta cuando ha cambiado', () => {
    const inicio = motor.iniciar(bien);
    const contado = (accion: Accion) =>
      motor.reducir(inicio, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);
    expect(contado({ tipo: 'pedir', pide: 'mostrar' })).toEqual([
      'Ahora la función pide a `T` que se muestre. Es otra función, y hay que volver a empezar.',
    ]);
    expect(contado({ tipo: 'usar', con: 'moneda', empatan: false })).toEqual([
      'Ahora se usa con dos monedas distintas. La función es la misma, y quien la haya rechazado al compilarla la sigue rechazando.',
    ]);
    expect(contado({ tipo: 'pedir', pide: 'las-dos' })).toEqual(['Ya estaba así.']);
  });

  it('los seis lenguajes están en la mesa', () => {
    expect(LENGUAJES).toHaveLength(6);
  });
});
