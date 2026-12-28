import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Estado } from './estado.ts';
import { DOS_VARIABLES, mesaDeLosDuenos } from './instrumento.ts';
import type { QueCambio } from './programa.ts';

probarMesa(mesaDeLosDuenos);

const { motor } = mesaDeLosDuenos;
/** Lo que se cuenta al seguir hasta el final. */
function contar(codigo: string): readonly string[] {
  let estado = motor.iniciar({ codigo });
  const dicho: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    dicho.push(paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' '));
  }
  return dicho;
}
/** Lo que se lee al tocar cada línea de un programa después de unos cuantos pasos, o al final. */
function porLineas(codigo: string, dados = Infinity): readonly string[] {
  let estado = motor.iniciar({ codigo });
  for (let van = 0; van < dados; van += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return codigo.split('\n').map((_, i) => motor.examinar(estado, `linea/${i + 1}`)?.explicacion ?? '');
}
/** Lo que se cuenta después de tocar unas cuantas líneas. */
function tocar(...cambios: readonly (readonly [QueCambio, number])[]): string {
  let estado: Estado = motor.iniciar({ codigo: DOS_VARIABLES });
  let dicho = '';
  for (const [que, linea] of cambios) {
    const paso = motor.reducir(estado, { tipo: 'cambia', cambio: { que, linea } });
    ({ estado } = paso);
    dicho = paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
  }
  return dicho;
}

describe('lo que se cuenta', () => {
  it('sigue a cada valor de una variable a otra', () => {
    expect(contar('fn main() {\n    let a = String::from("sol");\n    let b = a;\n}')).toEqual([
      '`a` es la dueña de `"sol"`.',
      '`"sol"` pasa de `a` a `b`. `a` se queda vacía.',
      'Se cierra la llave y se destruye `"sol"`, que era de `b`. `a` ya estaba vacía, y ahí no hay nada que destruir.',
    ]);
  });
  it('cuenta lo que entra en una función y lo que sale', () => {
    expect(
      contar(
        'fn pasar(t: String) -> String {\n    t\n}\nfn main() {\n    let b = pasar(String::from("sol"));\n}',
      ),
    ).toEqual([
      'Se entra en `pasar`. `t` es la dueña de `"sol"`.',
      '`pasar` devuelve `"sol"`, que sale de `t`. Será de quien lo reciba.',
      '`t` ya estaba vacía, y ahí no hay nada que destruir.',
      '`b` es la dueña de `"sol"`.',
      'Se cierra la llave y se destruye `"sol"`, que era de `b`.',
    ]);
  });
  it('se para en la línea que no compila, con su error', () => {
    const dicho = contar(
      'fn main() {\n    let a = String::from("sol");\n    let b = a;\n    println!("{}", a);\n}',
    );
    expect(dicho).toHaveLength(3);
    expect(dicho.at(-1)).toBe(
      'No compila. En la línea 4 hay `error[E0382]`. El valor de `a` se fue en la línea 3. Desde entonces no hay nada que usar.',
    );
  });
  it('si lo que falla es la segunda vuelta, la primera se sigue', () => {
    const dicho = contar(
      'fn main() {\n    let a = String::from("sol");\n    let mut n = 0;\n    while n < 2 {\n        drop(a);\n        n += 1;\n    }\n}',
    );
    expect(dicho.filter((uno) => uno.startsWith('`drop`'))).toEqual([
      '`drop` destruye `"sol"`, que era de `a`.',
    ]);
    expect(dicho.at(-1)).toContain('En la línea 5 hay `error[E0382]`');
  });
  it('una referencia no se queda con nada, y lo que cambia por ella es de otra', () => {
    expect(
      contar(
        'fn main() {\n    let mut t = String::from("mar");\n    let u = &mut t;\n    u.push_str("es");\n    let mut n = 1;\n    let m = &mut n;\n    *m += 1;\n    let v = vec![t];\n    let w = &v[0];\n    println!("{}", w);\n}',
      ).slice(1, 9),
    ).toEqual([
      '`u` apunta a lo que tiene `t`, que sigue siendo su dueña.',
      'Cambia lo que hay en `t`, a través de `u`.',
      '`n` vale `1`.',
      '`m` apunta a lo que tiene `n`, que sigue siendo su dueña.',
      'Cambia lo que hay en `n`, a través de `m`.',
      '`"mares"` pasa de `t` a `v[0]`. `t` se queda vacía. `v` es la dueña de `["mares"]`.',
      '`w` apunta a lo que hay en `v[…]`, que sigue en su sitio.',
      'Se lee `w`. Leer no cambia de dueña ningún valor.',
    ]);
    expect(
      contar(
        'fn main() {\n    let r = &mut String::from("mar");\n    r.push_str("es");\n    println!("{}", r);\n}',
      ).slice(0, 2),
    ).toEqual(['`r` apunta a un valor que no tiene nombre.', 'Cambia el valor al que apunta `r`.']);
  });
  it('una casilla que no existe es un pánico, también al escribirla', () => {
    const dicho = contar(
      'fn main() {\n    let v = vec![String::from("sol")];\n    let i = 3;\n    println!("{}", v[i]);\n}',
    );
    expect(dicho[2]).toBe(
      'El programa entra en pánico: `v` no tiene ninguna casilla 3. Va saliendo de las funciones y destruye lo que encuentra en cada una.',
    );
  });
  it('una longitud no baja de cero', () => {
    const dicho = contar(
      'fn main() {\n    let v: Vec<String> = Vec::new();\n    let n = v.len() - 1;\n    println!("{}", n);\n}',
    );
    expect(dicho[1]).toContain('El programa entra en pánico: `0 - 1` baja de cero');
  });
  it('un bucle que no acaba se corta', () => {
    expect(contar('fn main() {\n    let mut n = 0;\n    loop {\n        n += 1;\n    }\n}').at(-1)).toContain(
      'sigue dando vueltas',
    );
  });
});

describe('lo que se lee de una línea en la que no pasa nada', () => {
  const RAMA =
    'fn main() {\n    let n = 1;\n    let a = String::from("sol");\n    if n > 2 {\n        drop(a);\n    } else {\n        println!("{}", n);\n    }\n    {\n        println!("{}", n);\n    }\n}';
  const NADA = 'Al pasar por aquí no cambia nada.';
  const TODAVIA = 'Todavía no se ha llegado aquí.';

  it('antes de empezar no se ha llegado a ninguna', () => {
    expect(new Set(porLineas(RAMA, 0))).toEqual(new Set([TODAVIA]));
  });
  it('a mitad de camino se distingue lo pasado de lo que falta', () => {
    const lineas = porLineas(RAMA, 3);
    expect(lineas[0]).toBe(NADA);
    expect(lineas[5]).toBe(TODAVIA);
    expect(lineas[8]).toBe(TODAVIA);
  });
  it('al final se sabe por cuáles no se ha pasado', () => {
    const lineas = porLineas(RAMA);
    expect(lineas[0]).toBe(NADA);
    expect(lineas[4]).toBe('No se ha pasado por aquí.');
    for (const cual of [5, 7, 8, 10]) expect(lineas[cual]).toBe(NADA);
    expect(lineas).not.toContain(TODAVIA);
  });
  it('de un bucle se sale, y la forma de una estructura no se ejecuta', () => {
    const lineas = porLineas(
      'struct Nota {\n    texto: String,\n}\nfn main() {\n    let a = Nota { texto: String::from("sol") };\n    loop {\n        break;\n    }\n    println!("{}", a.texto);\n}',
    );
    expect(lineas.slice(0, 3)).toEqual(
      Array.from({ length: 3 }, () => 'Dice cómo es una estructura. Aquí no se ejecuta nada.'),
    );
    expect(lineas[5]).toBe(NADA);
    expect(lineas[6]).toBe('Por aquí se sale del bucle.');
    expect(lineas[7]).toBe('No se ha pasado por aquí.');
  });
});

describe('las maneras de que `a` se vaya antes', () => {
  it('sin tocar nada se va antes `b`', () => {
    expect(contar(DOS_VARIABLES).slice(-2)).toEqual([
      'Se cierra la llave y se destruye `"mar"`, que era de `b`.',
      'Se cierra la llave y se destruye `"sol"`, que era de `a`.',
    ]);
  });
  it('entregársela a `drop`', () => {
    expect(tocar(['suelta', 2], ['baja', 3])).toContain('Se destruyen en este orden: `"sol"` y `"mar"`.');
  });
  it('moverla a un bloque de dentro', () => {
    expect(tocar(['mueve-dentro', 2])).toBe(
      'Escribe `{ let c = a; }` debajo de la línea 2. Se destruyen en este orden: `"sol"` y `"mar"`.',
    );
  });
  it('asignarle otro valor, y para eso hace falta `mut`', () => {
    expect(tocar(['asigna', 2])).toContain('No compila. En la línea 3 hay `error[E0384]`.');
    expect(tocar(['asigna', 2], ['mut', 2])).toContain('en este orden: `"sol"`, `"mar"` y `"luz"`.');
  });
  it('moverla a una variable declarada después de `b`', () => {
    expect(tocar(['mueve', 2])).toContain('en este orden: `"mar"` y `"sol"`.');
    expect(tocar(['mueve', 2], ['baja', 3])).toContain('en este orden: `"sol"` y `"mar"`.');
  });
});

describe('lo que no se puede', () => {
  it('las dos que se llaman igual se distinguen, y siguen siendo ellas aunque se meta otra delante', () => {
    const DOS_IGUALES = 'fn main() {\n    let a = String::from("sol");\n    let a = String::from("mar");\n}';
    const { codigo: conOtra } = motor.reducir(motor.iniciar({ codigo: DOS_IGUALES }), {
      tipo: 'cambia',
      cambio: { que: 'mueve', linea: 2 },
    }).estado;
    const trasDar = (pasos: number, codigo: string): readonly string[] => {
      let estado = motor.iniciar({ codigo });
      for (let van = 0; van < pasos; van += 1) ({ estado } = motor.reducir(estado, { tipo: 'sigue' }));
      return motor.piezas(estado).flatMap((id) => {
        const pieza = id.startsWith('variable-') ? motor.examinar(estado, id) : null;
        return pieza === null ? [] : [`${id}: ${pieza.nombre}`];
      });
    };
    expect(trasDar(2, DOS_IGUALES)).toEqual([
      'variable-1-a: La variable `a`',
      'variable-2-a: La 2.ª variable `a`',
    ]);
    expect(trasDar(3, conOtra)).toEqual([
      'variable-1-a: La variable `a`',
      'variable-1-c: La variable `c`',
      'variable-2-a: La 2.ª variable `a`',
    ]);
  });
  it('no se mueve la llave de una función, y se dice', () => {
    expect(tocar(['sube', 4])).toBe('A la línea 4 no se le puede hacer eso.');
  });
  it('un programa mal escrito no se ejecuta, y se dice dónde está el fallo', () => {
    const estado = motor.iniciar({ codigo: 'fn main() {\n    let a = ;\n}' });
    expect(motor.siguiente(estado)).toBeNull();
    const [suceso] = motor.reducir(estado, { tipo: 'sigue' }).sucesos;
    expect(suceso === undefined ? '' : motor.narrar(suceso).texto).toContain('La línea 2 no se entiende');
  });
});
