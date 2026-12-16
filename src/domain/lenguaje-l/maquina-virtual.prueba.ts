import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../laboratorios/nucleo/historias.ts';
import { desensamblarModulo } from './bytecode.ts';
import { compilarABytecode } from './compilador-vm.ts';
import { aplicarReglasInterprete, ejecutarInterprete } from './interprete.ts';
import { aplicarReglasVm, ejecutarVm, motorMaquinaVirtual } from './maquina-virtual.ts';
import {
  PROGRAMA_CONTADOR,
  PROGRAMA_DESBORDA,
  PROGRAMA_HOLA,
  PROGRAMA_MUESTRA,
  PROGRAMA_PRESUPUESTO_AGOTADO,
  PROGRAMA_PRESUPUESTO_LIMITE,
  PROGRAMA_REGLAS,
  analizarPrograma,
} from './referencia.ts';
import type { Particula } from './valores.ts';

function compararConInterprete(fuente: string) {
  const analisis = analizarPrograma(fuente);
  expect(analisis.errores).toEqual([]);
  const resInt = ejecutarInterprete(analisis);
  const modulo = compilarABytecode(analisis);
  const resVm = ejecutarVm(modulo);
  expect(resVm).toEqual(resInt);
  return { resVm, modulo };
}

describe('máquina virtual de pila y compilador de bytecode de L', () => {
  it('coincide exactamente con el intérprete en todos los programas de referencia', () => {
    const { resVm: hola, modulo } = compararConInterprete(PROGRAMA_HOLA);
    expect(hola.salida).toEqual([
      'suma de cuadrados: 385',
      'raíz de 2: 1.4142135623730951',
      '7 / -2 = -3, 7 % -2 = 1',
      '0.1 + 0.2 = 0.30000000000000004',
      '1.0 / 0.0 = inf',
      'cierto',
    ]);
    const asm = desensamblarModulo(modulo);
    expect(asm).toContain('SUMA_E');
    expect(asm).toContain('NATIVA texto_n');
    expect(asm).toContain('GASTA');

    compararConInterprete(PROGRAMA_CONTADOR);
    compararConInterprete(PROGRAMA_MUESTRA);
    compararConInterprete(PROGRAMA_DESBORDA);
  });

  it('coincide con el intérprete en el límite exacto de presupuesto y al agotarlo', () => {
    compararConInterprete(PROGRAMA_PRESUPUESTO_LIMITE);
  });

  it('coincide con el intérprete al agotar el presupuesto en la unidad 1 000 001', () => {
    compararConInterprete(PROGRAMA_PRESUPUESTO_AGOTADO);
  });

  it('coincide con el intérprete en reglas.l y en los errores de partículas', () => {
    const analisis = analizarPrograma(PROGRAMA_REGLAS);
    expect(analisis.errores).toEqual([]);
    const modulo = compilarABytecode(analisis);
    const p0: Particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n };

    const p1Int = aplicarReglasInterprete(analisis, [p0], 0.1, { radio: 1, lado: 100 });
    const p1Vm = aplicarReglasVm(modulo, [p0], 0.1, { radio: 1, lado: 100 });
    expect(p1Vm).toEqual(p1Int);

    const p2Int = aplicarReglasInterprete(analisis, p1Int.particulas, 0.1, { radio: 1, lado: 100 });
    const p2Vm = aplicarReglasVm(modulo, p1Vm.particulas, 0.1, { radio: 1, lado: 100 });
    expect(p2Vm).toEqual(p2Int);

    const conError = analizarPrograma(`
      regla buena(p: Particula, dt: Num) -> Particula { devuelve p con { edad: p.edad + 1 }; }
      regla cambia_id(p: Particula, dt: Num) -> Particula { devuelve p con { id: 99 }; }
    `);
    expect(conError.errores).toEqual([]);
    expect(aplicarReglasVm(compilarABytecode(conError), [p0], 0.1)).toEqual(
      aplicarReglasInterprete(conError, [p0], 0.1),
    );

    const fallaRegla = analizarPrograma(`
      regla explota(p: Particula, dt: Num) -> Particula {
        sea z = 1 / 0;
        devuelve p con { edad: z };
      }
    `);
    expect(aplicarReglasVm(compilarABytecode(fallaRegla), [p0], 0.1)).toEqual(
      aplicarReglasInterprete(fallaRegla, [p0], 0.1),
    );

    const fallaInit = analizarPrograma('sea x = 1 / 0; fn principal() {}');
    expect(ejecutarVm(compilarABytecode(fallaInit))).toEqual(ejecutarInterprete(fallaInit));
    expect(aplicarReglasVm(compilarABytecode(fallaInit), [p0], 0.1)).toEqual(
      aplicarReglasInterprete(fallaInit, [p0], 0.1),
    );

    const sinPrincipal = analizarPrograma('sea x = 42;');
    expect(ejecutarVm(compilarABytecode(sinPrincipal))).toEqual(ejecutarInterprete(sinPrincipal));

    // Desensamblado cubre saltos, cortocircuitos y clausuras con capturas
    const modCompleto = compilarABytecode(
      analizarPrograma(`
        fn f() -> fn() -> Bool {
          var x = 1;
          devuelve fn() -> Bool {
            x = x + 1;
            si x > 1 { devuelve cierto y falso o cierto; } sino { devuelve falso; }
          };
        }
      `),
    );
    const asmCompleto = desensamblarModulo(modCompleto);
    expect(asmCompleto).toContain('CLAUSURA');
    expect(asmCompleto).toContain('SALTA_SI_FALSO_QUEDA');
    expect(asmCompleto).toContain('SALTA_SI_CIERTO_QUEDA');
    expect(asmCompleto).toContain('SALTA ');
  });

  it('cierra upvalues al salir de bloques, en clausuras anidadas y en bucles `para`', () => {
    compararConInterprete(`
      fn crear_cadena(base: Ent) -> fn() -> fn() -> Ent {
        var x = base;
        devuelve fn() -> fn() -> Ent {
          devuelve fn() -> Ent {
            x = x + 10;
            devuelve x;
          };
        };
      }
      fn desde_para() -> fn() -> Ent {
        para i en 5..8 {
          var v = i * 2;
          si i == 6 {
            devuelve fn() -> Ent {
              v = v + 1;
              devuelve v + i;
            };
          }
        }
        devuelve fn() -> Ent { devuelve 0; };
      }
      fn principal() {
        sea c1 = crear_cadena(1)();
        sea c2 = crear_cadena(100)();
        escribe(texto(c1()) ++ "," ++ texto(c1()) ++ "," ++ texto(c2()));
        sea p = desde_para();
        escribe(texto(p()) ++ "," ++ texto(p()));
      }
    `);

    // Dos clausuras hermanas comparten el mismo upvalue y una variable de bloque interior se cierra sin cerrar la exterior.
    compararConInterprete(`
      estructura Par { sube: fn() -> Ent, lee: fn() -> Ent }
      fn par_compartido() -> Par {
        var n = 0;
        si cierto {
          var interno = 10;
          sea lee_int = fn() -> Ent { interno = interno + 1; devuelve interno + n; };
          escribe(texto(lee_int()));
        }
        sea sube = fn() -> Ent { n = n + 1; devuelve n; };
        sea lee = fn() -> Ent { devuelve n; };
        n = n + 5;
        devuelve Par { sube: sube, lee: lee };
      }
      fn con_retorno_temprano(x: Ent) {
        si x < 0 {
          devuelve;
        } sino si x == 0 {
          escribe("cero");
        } sino {
          escribe("pos");
        }
      }
      fn principal() {
        sea p = par_compartido();
        escribe(texto(p.lee()) ++ "," ++ texto(p.sube()) ++ "," ++ texto(p.lee()));
        con_retorno_temprano(-1);
        con_retorno_temprano(0);
        con_retorno_temprano(2);
      }
    `);
  });

  it('coincide con el intérprete en todos los operadores de borde, NaN, estructuras y nativas de primer orden', () => {
    compararConInterprete(`
      estructura Caja { a: Ent, b: Num, c: Bool, d: Texto }
      fn aplica(f: fn(Num) -> Num, x: Num) -> Num { devuelve f(x); }
      fn marca(t: Texto, v: Ent) -> Ent { escribe(t); devuelve v; }
      fn principal() {
        sea c = Caja { d: "ok", c: cierto, b: 1.5, a: marca("uno", 1) };
        sea c2 = c con { a: marca("dos", 2), b: c.b + 2.5 };
        escribe(texto(c.a) ++ ":" ++ texto(c2.a) ++ ":" ++ texto(c2.b) ++ ":" ++ c2.d);
        sea nan = 0.0 / 0.0;
        escribe(texto(nan < 1.0) ++ texto(nan <= 1.0) ++ texto(nan > 1.0) ++ texto(nan >= 1.0));
        escribe(texto(nan == nan) ++ texto(nan != nan));
        escribe(texto(aplica(raiz, 16.0)) ++ "," ++ texto(aplica(suelo, -1.2)));
        escribe(texto(falso y (1 / 0 == 0)) ++ "," ++ texto(cierto o (1 / 0 == 0)));
        escribe(texto(min(-3, 5)) ++ "," ++ texto(max(-3, 5)) ++ "," ++ texto(abs(-7)));
        escribe(texto(min(-0.0, 0.0)) ++ "," ++ texto(max(-0.0, 0.0)) ++ "," ++ texto(abs(-2.5)));
        escribe(texto(7.5 % 2.0) ++ "," ++ texto(10 - 3 * 2));
      }
    `);

    compararConInterprete('fn principal() { sea x = 1 / 0; }');
    compararConInterprete('fn principal() { sea x = 1 % 0; }');
    compararConInterprete('fn principal() { sea m = -9223372036854775807 - 1; sea x = m / -1; }');
    compararConInterprete('fn principal() { sea m = -9223372036854775807 - 1; escribe(texto(m % -1)); }');
    compararConInterprete('fn principal() { sea m = -9223372036854775807 - 1; sea x = -m; }');
    compararConInterprete('fn principal() { sea m = -9223372036854775807 - 1; sea x = abs(m); }');
    compararConInterprete('fn principal() { sea x = ent(0.0 / 0.0); }');
  });

  it('recorre la máquina virtual instrucción a instrucción con el contrato Motor', () => {
    const historia = historiaPropia(motorMaquinaVirtual, {
      id: 'vm-contador',
      titulo: 'Contador en bytecode',
      invitacion: 'Observa pila, marcos y upvalues abiertos y cerrados.',
      configuracion: { fuente: PROGRAMA_CONTADOR },
      horizonte: 500,
      fotogramas: [0],
    });
    expect(historia.terminada).toBe(true);
    expect(historia.estado.salida).toEqual(['a: 3, b: 1']);
    expect(historia.estado.error).toBeNull();
    expect(JSON.stringify(historia.estado)).toBeTypeOf('string');
    for (const inv of motorMaquinaVirtual.invariantes) {
      expect(inv.seCumple(historia.estado), inv.nombre).toBe(true);
    }
    for (const id of motorMaquinaVirtual.piezas(historia.estado)) {
      expect(motorMaquinaVirtual.examinar(historia.estado, id)).not.toBeNull();
    }
  });
});
