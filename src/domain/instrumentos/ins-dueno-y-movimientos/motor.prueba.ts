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
  it('un bucle que no acaba se corta', () => {
    expect(contar('fn main() {\n    let mut n = 0;\n    loop {\n        n += 1;\n    }\n}').at(-1)).toContain(
      'sigue dando vueltas',
    );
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
