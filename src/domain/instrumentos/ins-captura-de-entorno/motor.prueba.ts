import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { colocar } from './colocar.ts';
import { mesaDeLaCaptura } from './instrumento.ts';
import { leer, motor } from './motor.ts';
import type { Estado } from './motor.ts';

function relato(fuente: string): {
  readonly textos: readonly string[];
  readonly estados: readonly [Estado, ...Estado[]];
  readonly final: Estado;
} {
  let final = motor.iniciar({ fuente });
  const estados: [Estado, ...Estado[]] = [final];
  const textos: string[] = [];
  for (let accion = motor.siguiente(final); accion !== null; accion = motor.siguiente(final)) {
    if (textos.length > 300) throw new Error('No acaba');
    const { estado, sucesos } = motor.reducir(final, accion);
    final = estado;
    estados.push(estado);
    textos.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { textos, estados, final };
}
function pieza(estado: Estado, id: string): PiezaViva {
  const suya = motor.examinar(estado, id);
  if (suya === null) throw new Error(`No hay ninguna pieza ${id}`);
  return suya;
}
const enlacesDe = (estado: Estado): readonly string[] =>
  pieza(estado, 'enlaces').partes.map((id) => pieza(estado, id).valor);

const CONTADOR = `estructura Par { suma: fn(), lee: fn() -> Ent }

fn contador() -> Par {
    var n = 0;
    sea suma = fn() { n = n + 1; };
    sea lee = fn() -> Ent { devuelve n; };
    suma();
    devuelve Par { suma: suma, lee: lee };
}

fn principal() {
    sea a = contador();
    a.suma();
    escribe(texto(a.lee()));
}
`;

describe('el contador del capítulo', () => {
  const { textos, estados, final } = relato(CONTADOR);

  it('se cuenta de principio a fin', () => {
    expect(textos).toEqual([
      'Llama a `contador`, y su marco se pone en la pila.',
      '`n` nace en la ranura 2 de la pila, con un 0.',
      'Se crea la función de la línea 5, que usa `n`. Se lleva un enlace nuevo, el 1, que mira la ranura 2.',
      'Se crea la función de la línea 6, que usa `n`. Esa ranura ya tiene un enlace, el 1, y se lleva el mismo.',
      'Llama a `suma`, la función de la línea 5.',
      'Por el enlace 1 llega a la ranura 2 y cambia `n`. Ahora vale 1.',
      'La función de la línea 5 vuelve.',
      '`contador` va a volver y su marco desaparecerá, así que `n` se copia en el enlace 1. Lo que devuelve se queda en `a`.',
      'Llama a `a.suma`, la función de la línea 5.',
      'Por el enlace 1 llega a `n`, que está dentro, y la cambia. Ahora vale 2.',
      'La función de la línea 5 vuelve.',
      'Llama a `a.lee`, la función de la línea 6.',
      'La función de la línea 6 vuelve con un 2. Ha leído `n` por el enlace 1.',
      'Escribe `2`.',
      '`principal` vuelve, y el programa acaba.',
    ]);
  });

  it('el botón dice lo que va a pasar', () => {
    const botones = estados.map((estado) => motor.describir({ tipo: 'seguir' }, estado));
    expect(botones).toEqual([
      'Llamar a `contador`',
      'Poner `n` en la pila',
      'Crear la función de la línea 5',
      'Crear la función de la línea 6',
      'Llamar a `suma`',
      'Cambiar `n`',
      'Volver de la función de la línea 5',
      'Volver de `contador`',
      'Llamar a `a.suma`',
      'Cambiar `n`',
      'Volver de la función de la línea 5',
      'Llamar a `a.lee`',
      'Volver de la función de la línea 6',
      'Escribir en la pantalla',
      'Volver de `principal`',
      'No queda nada que hacer',
    ]);
  });

  it('el marco en marcha avisa de lo que se va a perder', () => {
    expect(pieza(estados[2] ?? final, 'marco-2').explicacion).toBe(
      'Es la función que se está ejecutando. Cuando vuelva, su marco se quitará de la pila. De sus variables solo quedará lo que se haya copiado en un enlace.',
    );
  });

  it('el enlace pasa por los mismos estados que en el programa de Python', () => {
    const vistos = estados.flatMap((estado) => enlacesDe(estado));
    expect(vistos.filter((valor, lugar) => valor !== vistos[lugar - 1])).toEqual([
      'abierto, mira la ranura 2, donde hay un 0',
      'abierto, mira la ranura 2, donde hay un 1',
      'cerrado, con un 1 dentro',
      'cerrado, con un 2 dentro',
    ]);
  });

  it('las dos funciones llevan el mismo enlace', () => {
    const conLasDos = estados[4] ?? final;
    expect([pieza(conLasDos, 'ranura-3').nombre, pieza(conLasDos, 'ranura-3').valor]).toEqual([
      'La variable `suma`, en la ranura 3',
      'la función de la línea 5, con el enlace 1',
    ]);
    for (const id of ['ranura-3', 'ranura-4'])
      expect(pieza(conLasDos, id).relaciones.map(({ hacia }) => hacia)).toEqual(['enlace-1']);
  });

  it('al acabar, el enlace ya no lo usa nadie', () => {
    expect(pieza(final, 'enlace-1').explicacion).toBe(
      'Ninguna función de las que quedan lo lleva. El recolector se lo puede llevar.',
    );
    expect(pieza(final, 'escrito').valor).toBe('`2`');
  });
});

describe('otros programas', () => {
  it('el ejercicio: a la vez hay un enlace cerrado y otro abierto', () => {
    const { estados } = relato(
      CONTADOR.replace('    a.suma();\n', '    sea b = contador().suma;\n    b();\n'),
    );
    const parados = estados.map(enlacesDe).find((enlaces) => enlaces.length === 2);
    expect(parados).toEqual(['cerrado, con un 1 dentro', 'abierto, mira la ranura 3, donde hay un 0']);
  });

  it('las funciones que se crean dentro de lo que se devuelve se ven antes de volver', () => {
    const { textos } = relato(`estructura Par { suma: fn(), lee: fn() -> Ent }
fn contador() -> Par {
    var n = 7;
    devuelve Par { suma: fn() { n = n + 1; }, lee: fn() -> Ent { devuelve n; } };
}
fn principal() { sea a = contador(); }
`);
    expect(textos).toEqual([
      'Llama a `contador`, y su marco se pone en la pila.',
      '`n` nace en la ranura 2 de la pila, con un 7.',
      'Se crea la primera función de la línea 4, que usa `n`. Se lleva un enlace nuevo, el 1, que mira la ranura 2.',
      'Se crea la segunda función de la línea 4, que usa `n`. Esa ranura ya tiene un enlace, el 1, y se lleva el mismo.',
      '`contador` va a volver y su marco desaparecerá, así que `n` se copia en el enlace 1. Lo que devuelve se queda en `a`.',
      '`principal` vuelve, y el programa acaba.',
    ]);
  });

  it('cada vuelta de un bucle tiene su variable, y su enlace', () => {
    const { textos, final } = relato(`fn principal() {
    para i en 1..3 {
        sea lee = fn() -> Ent { devuelve i; };
        escribe(texto(lee()));
    }
}
`);
    const vuelta = (i: number): readonly string[] => [
      `\`i\` nace en la ranura 3 de la pila, con un ${i}.`,
      `Se crea la función de la línea 3, que usa \`i\`. Se lleva un enlace nuevo, el ${i}, que mira la ranura 3.`,
      'Llama a `lee`, la función de la línea 3.',
      `La función de la línea 3 vuelve con un ${i}. Ha leído \`i\` por el enlace ${i}.`,
      `Escribe \`${i}\`.`,
      `Se acaba el bloque de \`i\`, y antes se copia en el enlace ${i}.`,
    ];
    expect(textos).toEqual([...vuelta(1), ...vuelta(2), '`principal` vuelve, y el programa acaba.']);
    expect(final.nombres).toEqual(['i', 'i']);
  });

  it('una función de dentro de otra se lleva el enlace que ya tenía la de fuera', () => {
    const { textos } = relato(`fn principal() {
    var n = 1;
    sea fuera = fn() -> fn() -> Ent { devuelve fn() -> Ent { devuelve n; }; };
    sea dentro = fuera();
    escribe(texto(dentro()));
}
`);
    expect(textos.slice(3, 5)).toEqual([
      'Se crea la segunda función de la línea 3, que usa `n`. Se lleva el enlace 1, el que ya tenía la que la crea.',
      'La primera función de la línea 3 vuelve. Lo que devuelve se queda en `dentro`.',
    ]);
  });

  it('si cambia la variable quien la tiene en la pila, no hace falta ningún enlace', () => {
    const { textos } = relato(`fn principal() {
    var n = 1;
    sea lee = fn() -> Ent { devuelve n; };
    n = 5;
    escribe(texto(lee()));
}
`);
    expect(textos[2]).toBe(
      '`n` pasa a valer 5 en su ranura. Quien la busque por el enlace 1 la verá cambiada.',
    );
    expect(textos.at(-2)).toBe('Escribe `5`.');
  });

  it('una función que se da como argumento se lleva sus enlaces', () => {
    const { textos } = relato(`fn aplica(f: fn(Ent) -> Ent, x: Ent) -> Ent { devuelve f(x); }
fn principal() {
    sea a = 5;
    escribe(texto(aplica(fn(x: Ent) -> Ent { devuelve x + a; }, 1)));
}
`);
    expect(textos.slice(2)).toEqual([
      'Llama a `aplica` con la función de la línea 4 y un 1, y su marco se pone en la pila.',
      'Llama a `f`, la función de la línea 4, con un 1.',
      'La función de la línea 4 vuelve con un 6. Ha leído `a` por el enlace 1.',
      '`aplica` vuelve con un 6.',
      'Escribe `6`.',
      '`principal` va a volver y su marco desaparecerá, así que `a` se copia en el enlace 1. El programa acaba.',
    ]);
  });

  it('la que vuelve con un número después de guardar una variable dice las dos cosas', () => {
    const { textos } = relato(`fn cuenta() -> Ent {
    var n = 3;
    sea lee = fn() -> Ent { devuelve n; };
    devuelve lee();
}
fn principal() {
    escribe(texto(cuenta()));
}
`);
    expect(textos.at(-3)).toBe(
      '`cuenta` va a volver y su marco desaparecerá, así que `n` se copia en el enlace 1. Devuelve un 3.',
    );
  });

  it('por un enlace también se cambian un texto y una estructura', () => {
    const { textos } = relato(`estructura Punto { x: Ent, y: Ent }
fn principal() {
    var nombre = "ana";
    var sitio = Punto { x: 1, y: 2 };
    sea mueve = fn() { nombre = "eva"; sitio = Punto { x: 3, y: 4 }; };
    mueve();
}
`);
    expect(textos.filter((texto) => texto.startsWith('Por el enlace'))).toEqual([
      'Por el enlace 1 llega a la ranura 1 y cambia `nombre`. Ahora vale `"eva"`.',
      'Por el enlace 2 llega a la ranura 2 y cambia `sitio`. Ahora es un `Punto`.',
    ]);
  });

  it('un programa que falla se para y lo dice', () => {
    const { textos } = relato('fn principal() {\n    var n = 0;\n    n = 1 / n;\n}\n');
    expect(textos.at(-1)).toBe('El programa se para en la línea 3. No se puede dividir un `Ent` entre cero.');
  });
});

describe('lo que escribe el lector', () => {
  it('dice en qué línea está el error', () => {
    expect(leer('fn principal() {\n    sea a = b;\n}\n')).toEqual({
      error: 'Línea 2. `b` no está declarado aquí.',
    });
  });

  it('hace falta `principal`', () => {
    expect(leer('fn otra() { }\n')).toEqual({
      error: 'Falta una función `principal`, que es por donde empieza.',
    });
  });
});

describe('las escenas', () => {
  it.each(mesaDeLaCaptura.escenarios.map((escena) => [escena.id, escena] as const))(
    '%s acaba dentro de su horizonte',
    (_, { configuracion, horizonte }) => {
      expect(relato(configuracion.fuente).textos.length).toBeLessThanOrEqual(horizonte);
    },
  );
});

describe('dónde se dibuja cada cosa', () => {
  it('un enlace abierto va a la altura de su ranura, y al cerrarse, al primer renglón que quede libre', () => {
    const { estados, final } = relato(CONTADOR);
    // De abajo arriba: `principal`, `contador`, `n`, `suma` y `lee`.
    expect(colocar(estados[4] ?? final)).toEqual({ renglones: 5, enlaces: [2] });
    // `a` ocupa tres: el suyo y uno por cada función que lleva dentro.
    expect(colocar(estados[8] ?? final)).toEqual({ renglones: 4, enlaces: [0] });
  });

  it('los cerrados dejan su sitio a los abiertos', () => {
    const { estados, final } = relato(
      CONTADOR.replace('    a.suma();\n', '    sea b = contador().suma;\n    b();\n'),
    );
    const parado = estados.find((estado) => enlacesDe(estado).length === 2) ?? final;
    expect(colocar(parado).enlaces).toEqual([0, 5]);
  });
});
