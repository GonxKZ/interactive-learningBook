import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../laboratorios/nucleo/historias.ts';
import { describirFicha } from './fichas.ts';
import { imprimirExpresion, imprimirPrograma } from './impresor.ts';
import { tokenizar } from './lexico.ts';
import { TABLA_PRATT_DE_L, analizarCodigo, compararAstSinTramos, motorSintactico } from './sintactico.ts';

describe('analizador sintáctico de L', () => {
  it('respeta precedencia, asociatividad y que `no` está por debajo de las comparaciones', () => {
    const res = analizarCodigo(`
      sea a = 10 - 2 - 3;
      sea b = 10 - 2 * 5;
      sea c = no x == y;
      sea d = x y z o w;
      sea e = -p.y * 2.0;
      sea f = p con { x: 1.0 } con { y: 2.0 }.y;
    `);
    expect(res.errores).toEqual([]);
    expect(imprimirPrograma(res.programa)).toBe(
      [
        'sea a = 10 - 2 - 3;',
        'sea b = 10 - 2 * 5;',
        'sea c = no (x == y);',
        'sea d = x y z o w;',
        'sea e = -p.y * 2.0;',
        'sea f = p con { x: 1.0 } con { y: 2.0 }.y;',
      ].join('\n'),
    );
  });

  it('permite `y` y `o` como nombres en campos, parámetros y variables y como operadores infijos', () => {
    const res = analizarCodigo(`
      estructura Punto { x: Num, y: Num, o: Bool }
      fn prueba(y: Bool, o: Bool) -> Bool {
        sea p = Punto { x: 1.0, y: 2.0, o: y y o o y };
        devuelve p.o y (p.y > 0.0);
      }
    `);
    expect(res.errores).toEqual([]);
    const reimpreso = imprimirPrograma(res.programa);
    const deNuevo = analizarCodigo(reimpreso);
    expect(deNuevo.errores).toEqual([]);
    expect(compararAstSinTramos(res.programa, deNuevo.programa)).toBe(true);
  });

  it('rechaza comparaciones encadenadas sin paréntesis pero admite las parentizadas', () => {
    const enc1 = analizarCodigo('sea x = 1 < 2 < 3;');
    expect(enc1.errores).toHaveLength(1);
    expect(enc1.errores[0]?.codigo).toBe('comparacion-encadenada');
    expect(enc1.errores[0]?.mensaje).toContain('< y < no se pueden encadenar');

    const enc2 = analizarCodigo('sea x = a == b != c;');
    expect(enc2.errores).toHaveLength(1);
    expect(enc2.errores[0]?.codigo).toBe('comparacion-encadenada');

    const valida = analizarCodigo('sea x = (a == b) == c; sea y = a < b == c < d;');
    expect(valida.errores).toEqual([]);
  });

  it('rechaza asignaciones en condiciones de `si` y literales de estructura sin paréntesis en `si` y `para`', () => {
    const asig = analizarCodigo('fn f(x: Ent) { si x = 0 {} }');
    expect(asig.errores.length).toBeGreaterThanOrEqual(1);
    expect(asig.errores[0]?.mensaje).toContain('`{`');

    const structEnSi = analizarCodigo('fn f() { si P { x: 1 } {} }');
    expect(structEnSi.errores.length).toBeGreaterThanOrEqual(1);
    expect(structEnSi.errores[0]?.codigo).toBe('estructura-sin-parentesis');
    expect(structEnSi.errores[0]?.mensaje).toContain('aquí la llave abre el bloque');

    const conEnSi = analizarCodigo('fn f(p: P) { si p con { x: 1 } {} }');
    expect(conEnSi.errores.length).toBeGreaterThanOrEqual(1);
    expect(conEnSi.errores[0]?.codigo).toBe('estructura-sin-parentesis');

    const vacioValido = analizarCodigo('fn f(ok: Bool) { si ok {} }');
    expect(vacioValido.errores).toEqual([]);

    const parentizado = analizarCodigo('fn f() { si (P { x: 1 }).x == 1 {} }');
    expect(parentizado.errores).toEqual([]);
  });

  it('analiza estructuras, reglas, funciones anónimas, si/sino si/sino, para y tipos función', () => {
    const fuente = `
      estructura Particula { id: Ent, x: Num, y: Num, vx: Num, vy: Num, edad: Ent, }
      sea G = 9.8;
      fn crear_contador(inicio: Ent,) -> fn() -> Ent {
        var n: Ent = inicio;
        devuelve fn() -> Ent {
          n = n + 1;
          devuelve n;
        };
      }
      regla suelo(p: Particula, dt: Num) -> Particula {
        si p.y < 1.0 {
          devuelve p con { y: 1.0, vy: -p.vy * 0.9, };
        } sino si p.y > 10.0 {
          devuelve p con { y: 10.0 };
        } sino {
          devuelve p;
        }
      }
      fn principal() {
        para i en 0..10 {
          devuelve;
        }
      }
    `;
    const res = analizarCodigo(fuente);
    expect(res.errores).toEqual([]);
    const impreso = imprimirPrograma(res.programa);
    const reanalizado = analizarCodigo(impreso);
    expect(reanalizado.errores).toEqual([]);
    expect(compararAstSinTramos(res.programa, reanalizado.programa)).toBe(true);
  });

  it('rechaza `var` en el nivel superior, mutación de campos y se recupera para hallar varios errores', () => {
    const varGlobal = analizarCodigo('var x = 1; sea y = 2;');
    expect(varGlobal.errores).toHaveLength(1);
    expect(varGlobal.errores[0]?.codigo).toBe('var-en-nivel-superior');
    expect(varGlobal.programa.declaraciones.length).toBeGreaterThanOrEqual(1);

    const campoMutado = analizarCodigo('fn f(p: P) { p.x = 1.0; sea ok = 2; }');
    expect(campoMutado.errores.length).toBeGreaterThanOrEqual(1);
    expect(campoMutado.errores[0]?.codigo).toBe('campo-inmutable');

    const multiples = analizarCodigo('fn a( { sea x = 1; } fn b() { sea y = ; sea z = 2; }');
    expect(multiples.errores.length).toBeGreaterThanOrEqual(2);

    const fnLocal = analizarCodigo('fn f() { fn g() {} }');
    expect(fnLocal.errores[0]?.codigo).toBe('funcion-con-nombre-en-bloque');

    const suelta = analizarCodigo('123;');
    expect(suelta.errores[0]?.codigo).toBe('declaracion-inesperada');

    const profundo = analizarCodigo(`sea x = ${'('.repeat(250)}1${')'.repeat(250)};`);
    expect(profundo.errores.some((e) => e.codigo === 'anidamiento-excesivo')).toBe(true);

    // Recuperación en declaraciones incompletas y utilidades de impresión/descripción
    expect(analizarCodigo('estructura {}').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('estructura E ;').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('estructura E { 123: Ent }').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('estructura E { x Ent }').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('fn () {}').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('fn f(123: Ent) {}').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('fn f(x Ent) {}').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('sea x = P { 123: 1 };').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('sea x = P { a 1 };').errores.length).toBeGreaterThan(0);
    expect(analizarCodigo('fn f() { sea a = 1; sea b = 2; }').programa.declaraciones).toHaveLength(1);

    const a = analizarCodigo('sea x = 1 + 2;').programa;
    const b = analizarCodigo('fn f() {}').programa;
    expect(compararAstSinTramos(a, b)).toBe(false);
    const decl = a.declaraciones[0];
    if (decl?.clase === 'ligadura') {
      expect(imprimirExpresion(decl.valor)).toBe('1 + 2');
    }
    const { fichas } = tokenizar('"hola"');
    expect(describirFicha(fichas[0] ?? { tipo: 'fin', lexema: '', tramo: a.tramo, regla: 'fin' })).toContain(
      '"hola"',
    );
    expect(describirFicha(fichas[1] ?? { tipo: 'fin', lexema: '', tramo: a.tramo, regla: 'fin' })).toContain(
      'final',
    );
  });

  it('permite cambiar la tabla de Pratt para experimentar con la precedencia de `no`', () => {
    const tablaEstiloC = {
      ...TABLA_PRATT_DE_L,
      prefijoNo: 80,
    };
    const comoL = analizarCodigo('sea r = no a == b;');
    const comoC = analizarCodigo('sea r = no a == b;', { tablaPratt: tablaEstiloC });
    expect(comoL.errores).toEqual([]);
    expect(comoC.errores).toEqual([]);
    expect(compararAstSinTramos(comoL.programa, comoC.programa)).toBe(false);
  });

  it('recorre el análisis sintáctico paso a paso con el contrato Motor', () => {
    const historia = historiaPropia(motorSintactico, {
      id: 'pratt-basico',
      titulo: 'Descenso y Pratt',
      invitacion: 'Sigue cómo se construye el árbol.',
      configuracion: { fuente: 'fn doble(x: Ent) -> Ent { devuelve x * 2; }' },
      horizonte: 200,
      fotogramas: [0],
    });
    expect(historia.terminada).toBe(true);
    expect(historia.estado.errores).toEqual([]);
    expect(historia.estado.traza.length).toBeGreaterThan(0);
    expect(JSON.stringify(historia.estado)).toBeTypeOf('string');
    for (const inv of motorSintactico.invariantes) {
      expect(inv.seCumple(historia.estado), inv.nombre).toBe(true);
    }
    for (const id of motorSintactico.piezas(historia.estado)) {
      expect(motorSintactico.examinar(historia.estado, id)).not.toBeNull();
    }
  });
});
