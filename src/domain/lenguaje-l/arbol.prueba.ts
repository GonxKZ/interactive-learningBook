import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { programaDe } from './_pruebas/a-mano.ts';
import { NOMBRE_DE_NODO, aplanar, escribirReal, escribirTexto, indexarArbol, mismoArbol } from './arbol.ts';
import { partirEnFichas } from './lexico.ts';

const FUENTE = `estructura P { a: Ent }
regla r(p: Particula, dt: Num) -> Particula { devuelve p con { x: 1.5 }; }
fn f(g: fn(Ent) -> Ent) {
  var x: Ent = 1;
  x = -g(x) + P { a: 2 }.a;
  si cierto {} sino { "a"; }
  para i en 0..3 { fn() {}; }
}`;

describe('el árbol como dibujo', () => {
  it('pone a cada nodo su rótulo y el papel que hace', () => {
    const lineas = Array.from(indexarArbol(programaDe(FUENTE)).values(), ({ nodo, papel, profundidad }) => {
      const { clase, rotulo } = aplanar(nodo);
      return `${'  '.repeat(profundidad)}${papel}: ${NOMBRE_DE_NODO[clase]} ${rotulo}`;
    });
    expect(`\n${lineas.join('\n')}`).toMatchInlineSnapshot(`
      "
      raíz: Programa programa
        declaración 1: Declaración de estructura estructura P
          campo: Campo a
            tipo: Tipo Ent
        declaración 2: Regla regla r
          parámetro 1: Parámetro p
            tipo: Tipo Particula
          parámetro 2: Parámetro dt
            tipo: Tipo Num
          resultado: Tipo Particula
          cuerpo: Bloque { }
            sentencia: Devolución devuelve
              valor: Copia con cambios con
                original: Nombre p
                cambio: Valor de un campo x
                  valor: Real 1.5
        declaración 3: Función fn f
          parámetro: Parámetro g
            tipo: Tipo de función fn
              parámetro: Tipo Ent
              resultado: Tipo Ent
          cuerpo: Bloque { }
            sentencia 1: Declaración de variable var x
              tipo: Tipo Ent
              valor: Entero 1
            sentencia 2: Asignación x =
              valor: Operación +
                izquierdo: Operación de un operando -
                  operando: Llamada ( )
                    función: Nombre g
                    argumento: Nombre x
                derecho: Lectura de un campo .a
                  estructura: Estructura nueva P
                    campo: Valor de un campo a
                      valor: Entero 2
            sentencia 3: Condicional si
              condición: Booleano cierto
              si se cumple: Bloque { }
              si no: Bloque { }
                sentencia: Expresión suelta ;
                  expresión: Texto "a"
            sentencia 4: Bucle para i
              desde: Entero 0
              hasta: Entero 3
              cuerpo: Bloque { }
                sentencia: Expresión suelta ;
                  expresión: Función sin nombre fn
                    cuerpo: Bloque { }"
    `);
  });

  it('da a cada nodo su padre y sus hijos', () => {
    const lugares = indexarArbol(programaDe(FUENTE));
    for (const { nodo, padre } of lugares.values()) {
      for (const { nodo: hijo } of aplanar(nodo).hijos) expect(lugares.get(hijo)?.padre).toBe(nodo.id);
      if (padre === null) expect(nodo.clase).toBe('programa');
    }
  });
});

describe('dos árboles', () => {
  it('son el mismo aunque cambien los espacios y los paréntesis de más', () => {
    const uno = programaDe('sea a = 1 + 2 * 3;');
    expect(mismoArbol(uno, programaDe('sea a\n= (1) + ((2 * 3));'))).toBe(true);
    for (const otro of [
      'sea a = (1 + 2) * 3;',
      'sea b = 1 + 2 * 3;',
      'sea a = 1 + 2 * 4;',
      'sea a = 1 - 2 * 3;',
    ]) {
      expect(mismoArbol(uno, programaDe(otro))).toBe(false);
    }
    expect(mismoArbol(programaDe('sea a = 1;'), programaDe('sea a = "1";'))).toBe(false);
  });
});

describe('escribir literales', () => {
  it.each([
    [0, '0.0'],
    [1, '1.0'],
    [0.1, '0.1'],
    [1e21, '1.0e+21'],
    [1.5e-7, '1.5e-7'],
    [Infinity, '1.0e999'],
  ])('%d se escribe `%s`', (valor, escrito) => {
    expect(escribirReal(valor)).toBe(escrito);
  });

  it('pone los escapes que hacen falta', () => {
    expect(escribirTexto('a"b\\c\nd\te\r\u0000ñ🚀')).toBe(String.raw`"a\"b\\c\nd\te\u{D}\u{0}ñ🚀"`);
  });

  test.prop([fc.double({ min: 0, noNaN: true })])('un real se lee como se escribió', (valor) => {
    const { fichas, errores } = partirEnFichas(escribirReal(valor));
    expect(errores).toEqual([]);
    expect(fichas.map((ficha) => ficha.valor)).toEqual([valor, null]);
  });

  test.prop([fc.string({ unit: 'binary' })])('un texto se lee como se escribió', (valor) => {
    const { fichas, errores } = partirEnFichas(escribirTexto(valor));
    expect(errores).toEqual([]);
    expect(fichas.map((ficha) => ficha.valor)).toEqual([valor.normalize('NFC'), null]);
  });
});
