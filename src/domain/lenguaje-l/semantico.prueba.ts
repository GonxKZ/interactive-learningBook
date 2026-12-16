import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../laboratorios/nucleo/historias.ts';
import { comprobarPrograma, motorTipos } from './comprobador.ts';
import { motorResolutor, esNombreNativaSimple, resolverPrograma } from './resolutor.ts';
import { analizarCodigo } from './sintactico.ts';
import { formatearTipo } from './tipos.ts';

function comprobar(fuente: string) {
  const sint = analizarCodigo(fuente);
  expect(sint.errores).toEqual([]);
  const res = resolverPrograma(sint.programa);
  const tipos = comprobarPrograma(sint.programa, res);
  return { sint, res, tipos, errores: [...res.errores, ...tipos.errores] };
}

describe('resolutor de nombres y comprobador de tipos de L', () => {
  it('acepta `1 + 2`, `num(1) + 2.0`, ocultación en bloques y clausuras con variables capturadas', () => {
    const { res, tipos, errores } = comprobar(`
      fn crear_contador(inicio: Ent) -> fn() -> Ent {
        var n = inicio;
        devuelve fn() -> Ent {
          n = n + 1;
          devuelve n;
        };
      }
      fn principal() {
        sea a = 1;
        si cierto {
          sea a = 2;
          escribe(texto(a));
        }
        sea x = num(a) + 2.0;
        sea c = crear_contador(0);
        escribe(texto(c()) ++ " " ++ texto(x));
      }
    `);
    expect(errores).toEqual([]);
    const simbolosN = [...res.simbolos.values()].filter((s) => s.nombre === 'n');
    expect(simbolosN).toHaveLength(1);
    expect(simbolosN[0]?.capturada).toBe(true);
    expect(tipos.nativasPorLlamada.size).toBeGreaterThanOrEqual(4);
  });

  it('rechaza todos los errores estáticos de la sección 13', () => {
    // 1 + 2.0 (sin conversiones implícitas)
    const e1 = comprobar('sea x = 1 + 2.0;');
    expect(e1.errores).toHaveLength(1);
    expect(e1.errores[0]?.codigo).toBe('tipos-incompatibles-operador');

    // f dentro de su propio cuerpo (sin recursión)
    const e2 = comprobar('fn f(n: Ent) -> Ent { devuelve f(n - 1); }');
    expect(e2.errores.some((e) => e.mensaje.includes('f no está declarado aquí'))).toBe(true);

    // var f = fn... (una var solo guarda datos)
    const e3 = comprobar('fn p() { var f = fn(x: Ent) -> Ent { devuelve x; }; }');
    expect(e3.errores.some((e) => e.mensaje.includes('una var solo guarda datos'))).toBe(true);

    // var con estructura que contiene una función
    const e3b = comprobar(`
      estructura Caja { f: fn(Ent) -> Ent }
      fn p() { var c = Caja { f: fn(x: Ent) -> Ent { devuelve x; } }; }
    `);
    expect(e3b.errores.some((e) => e.mensaje.includes('una var solo guarda datos'))).toBe(true);

    // función con un camino sin devuelve
    const e4 = comprobar('fn f(b: Bool) -> Ent { si b { devuelve 1; } }');
    expect(e4.errores.some((e) => e.codigo === 'falta-devuelve')).toBe(true);

    // sobrecargada usada como valor
    const e5 = comprobar('sea f = texto;');
    expect(e5.errores.some((e) => e.codigo === 'sobrecargada-como-valor')).toBe(true);
  });

  it('impide estructuras recursivas, comparación de estructuras/funciones, y valida nominalidad', () => {
    const rec = comprobar('estructura Nodo { siguiente: Nodo }');
    expect(rec.errores.some((e) => e.codigo === 'tipo-no-declarado')).toBe(true);

    const nominal = comprobar(`
      estructura A { x: Ent }
      estructura B { x: Ent }
      fn f(a: A) -> B { devuelve a; }
    `);
    expect(nominal.errores.some((e) => e.codigo === 'tipo-incompatible')).toBe(true);

    const cmpStruct = comprobar(`
      estructura P { x: Ent }
      sea r = P { x: 1 } == P { x: 1 };
    `);
    expect(cmpStruct.errores.some((e) => e.codigo === 'tipo-no-comparable')).toBe(true);

    const cmpFn = comprobar(`
      fn a() {}
      fn b() {}
      sea r = a == b;
    `);
    expect(cmpFn.errores.some((e) => e.codigo === 'tipo-no-comparable')).toBe(true);
  });

  it('comprueba ámbitos, redeclaración, mutabilidad, condición Bool, Nada y firma de regla', () => {
    expect(comprobar('fn f(x: Ent) { sea x = 1; }').errores[0]?.codigo).toBe('nombre-duplicado');
    expect(comprobar('fn f() { sea a = 1; a = 2; }').errores[0]?.codigo).toBe('asignacion-inmutable');
    expect(comprobar('fn f() { para i en 0..3 { i = 1; } }').errores[0]?.codigo).toBe('asignacion-inmutable');
    expect(comprobar('fn f() { si 1 {} }').errores[0]?.codigo).toBe('tipo-incompatible');
    expect(comprobar('fn g() {} fn f() { sea x = g(); }').errores[0]?.codigo).toBe('tipo-nada-prohibido');
    expect(comprobar('regla mala(p: Particula) -> Particula { devuelve p; }').errores[0]?.codigo).toBe(
      'firma-de-regla-invalida',
    );

    const buena = comprobar(`
      regla gravedad(p: Particula, dt: Num) -> Particula {
        devuelve p con { vy: p.vy - 9.8 * dt };
      }
    `);
    expect(buena.errores).toEqual([]);
  });

  it('resuelve sobrecargas de texto, abs, min y max y permite nativas simples como valor', () => {
    const ok = comprobar(`
      fn aplicar(f: fn(Num) -> Num, x: Num) -> Num {
        devuelve f(x);
      }
      fn principal() {
        sea s = texto(1) ++ texto(2.0) ++ texto(cierto) ++ texto("!");
        sea a = abs(-3) + min(1, 2) + max(3, 4);
        sea b = abs(-3.0) + min(1.0, 2.0) + max(3.0, 4.0) + aplicar(raiz, 4.0);
        escribe(s ++ texto(a) ++ texto(b));
      }
    `);
    expect(ok.errores).toEqual([]);
    const nativas = [...ok.tipos.nativasPorLlamada.values()];
    expect(nativas).toContain('texto_e');
    expect(nativas).toContain('texto_n');
    expect(nativas).toContain('texto_b');
    expect(nativas).toContain('texto_t');
    expect(nativas).toContain('abs_e');
    expect(nativas).toContain('abs_n');
    expect(nativas).toContain('min_e');
    expect(nativas).toContain('min_n');
    expect(nativas).toContain('max_e');
    expect(nativas).toContain('max_n');
    expect(formatearTipo({ clase: 'primitivo', nombre: 'Ent' })).toBe('Ent');
  });

  it('recorre el resolutor y el comprobador paso a paso con el contrato Motor', () => {
    const fuente = `
      fn contador() -> fn() -> Ent {
        var n = 0;
        devuelve fn() -> Ent { n = n + 1; devuelve n; };
      }
    `;
    const hRes = historiaPropia(motorResolutor, {
      id: 'resolutor',
      titulo: 'Resolutor',
      invitacion: 'Mira las ranuras y las capturas.',
      configuracion: { fuente },
      horizonte: 200,
      fotogramas: [0],
    });
    expect(hRes.terminada).toBe(true);
    expect(hRes.estado.errores).toEqual([]);
    expect(JSON.stringify(hRes.estado)).toBeTypeOf('string');
    for (const inv of motorResolutor.invariantes) expect(inv.seCumple(hRes.estado)).toBe(true);
    for (const id of motorResolutor.piezas(hRes.estado)) {
      expect(motorResolutor.examinar(hRes.estado, id)).not.toBeNull();
    }

    const hTipos = historiaPropia(motorTipos, {
      id: 'tipos',
      titulo: 'Comprobador',
      invitacion: 'Mira los juicios de tipos.',
      configuracion: { fuente },
      horizonte: 200,
      fotogramas: [0],
    });
    expect(hTipos.terminada).toBe(true);
    expect(hTipos.estado.errores).toEqual([]);
    expect(JSON.stringify(hTipos.estado)).toBeTypeOf('string');
    for (const inv of motorTipos.invariantes) expect(inv.seCumple(hTipos.estado)).toBe(true);
    for (const id of motorTipos.piezas(hTipos.estado)) {
      expect(motorTipos.examinar(hTipos.estado, id)).not.toBeNull();
    }
  });

  it('cubre capturas a varios niveles y todos los errores de estructuras, llamadas, sobrecargas y control', () => {
    // Captura transitiva a dos niveles (clausura dentro de clausura)
    const anidada = comprobar(`
      fn crear() -> fn() -> fn() -> Ent {
        var n = 0;
        devuelve fn() -> fn() -> Ent {
          devuelve fn() -> Ent {
            n = n + 1;
            devuelve n;
          };
        };
      }
    `);
    expect(anidada.errores).toEqual([]);
    const descs = [...anidada.res.funciones.values()];
    expect(descs.some((d) => d.capturas.some((c) => !c.esLocal))).toBe(true);

    // Errores de estructuras
    expect(comprobar('estructura Ent { x: Ent }').errores[0]?.codigo).toBe('estructura-duplicada');
    expect(comprobar('estructura E { x: Ent, x: Num }').errores[0]?.codigo).toBe('campo-duplicado');
    expect(comprobar('estructura E { x: Nada }').errores[0]?.codigo).toBe('tipo-nada-prohibido');
    expect(comprobar('sea p = Inexistente { x: 1 };').errores[0]?.codigo).toBe('estructura-no-declarada');
    expect(
      comprobar('estructura E { x: Ent, y: Num } sea p = E { x: 1, x: 2, z: 3 };').errores.length,
    ).toBeGreaterThanOrEqual(3);
    expect(comprobar('estructura E { x: Ent } sea p = E { x: 1.0 };').errores[0]?.codigo).toBe(
      'tipo-incompatible',
    );
    expect(comprobar('sea p = 1 con { x: 2 };').errores[0]?.codigo).toBe('acceso-no-estructura');
    expect(
      comprobar('estructura E { x: Ent } sea p = E { x: 1 } con { x: 2, x: 3, z: 4 };').errores.length,
    ).toBeGreaterThanOrEqual(2);
    expect(comprobar('estructura E { x: Ent } sea p = E { x: 1 } con { x: 1.0 };').errores[0]?.codigo).toBe(
      'tipo-incompatible',
    );
    expect(comprobar('sea a = 1; sea b = a.x;').errores[0]?.codigo).toBe('acceso-no-estructura');
    expect(comprobar('estructura E { x: Ent } sea a = E { x: 1 }.z;').errores[0]?.codigo).toBe(
      'campo-desconocido',
    );

    // Errores de operadores y sentencias
    expect(comprobar('sea a = no 1;').errores[0]?.codigo).toBe('tipos-incompatibles-operador');
    expect(comprobar('sea a = -"hola";').errores[0]?.codigo).toBe('tipos-incompatibles-operador');
    expect(comprobar('sea a = 1 y cierto;').errores[0]?.codigo).toBe('tipos-incompatibles-operador');
    expect(comprobar('sea a = "a" ++ 1;').errores[0]?.codigo).toBe('tipos-incompatibles-operador');
    expect(comprobar('sea a = 1 == 1.0;').errores[0]?.codigo).toBe('tipos-incompatibles-operador');
    expect(comprobar('sea a = "a" < "b";').errores[0]?.codigo).toBe('tipos-incompatibles-operador');
    expect(comprobar('fn f() { para i en 0.0..1.0 {} }').errores).toHaveLength(2);
    expect(comprobar('fn f() { devuelve 1; }').errores[0]?.codigo).toBe('tipo-incompatible');
    expect(comprobar('fn f() -> Ent { devuelve; }').errores[0]?.codigo).toBe('tipo-incompatible');
    expect(comprobar('fn f() -> Ent { devuelve 1.0; }').errores[0]?.codigo).toBe('tipo-incompatible');
    expect(comprobar('fn f(x: Nada) {}').errores[0]?.codigo).toBe('tipo-nada-prohibido');
    expect(comprobar('fn f() { sea x: Nada = 1; }').errores[0]?.codigo).toBe('tipo-nada-prohibido');
    expect(comprobar('fn f() { sea x: Num = 1; }').errores[0]?.codigo).toBe('tipo-incompatible');
    expect(comprobar('fn f() { var x = 1; x = 1.0; }').errores[0]?.codigo).toBe('tipo-incompatible');
    expect(comprobar('fn f() { z = 1; }').errores[0]?.codigo).toBe('nombre-no-declarado');
    expect(comprobar('fn f() { texto = 1; }').errores[0]?.codigo).toBe('asignacion-inmutable');
    expect(comprobar('fn f() { RADIO = 1.0; }').errores[0]?.codigo).toBe('asignacion-inmutable');
    expect(comprobar('fn f(a: Ent) { a = 2; }').errores[0]?.codigo).toBe('asignacion-inmutable');
    expect(comprobar('fn f() { escribe = escribe; }').errores[0]?.codigo).toBe('asignacion-inmutable');

    // Errores de llamadas y sobrecargas
    expect(comprobar('sea x = 1; sea y = x();').errores[0]?.codigo).toBe('no-es-funcion');
    expect(comprobar('fn f(a: Ent) -> Ent { devuelve a; } sea x = f();').errores[0]?.codigo).toBe(
      'aridad-incorrecta',
    );
    expect(comprobar('fn f(a: Ent) -> Ent { devuelve a; } sea x = f(1.0);').errores[0]?.codigo).toBe(
      'tipo-incompatible',
    );
    expect(comprobar('sea x = texto();').errores[0]?.codigo).toBe('aridad-incorrecta');
    expect(comprobar('estructura E { a: Ent } sea x = texto(E { a: 1 });').errores[0]?.codigo).toBe(
      'sobrecarga-sin-coincidencia',
    );
    expect(comprobar('sea x = abs();').errores[0]?.codigo).toBe('aridad-incorrecta');
    expect(comprobar('sea x = abs("a");').errores[0]?.codigo).toBe('sobrecarga-sin-coincidencia');
    expect(comprobar('sea x = min(1);').errores[0]?.codigo).toBe('aridad-incorrecta');
    expect(comprobar('sea x = min(1, 2.0);').errores[0]?.codigo).toBe('sobrecarga-sin-coincidencia');
    expect(comprobar('sea x = max(cierto, falso);').errores[0]?.codigo).toBe('sobrecarga-sin-coincidencia');
    expect(comprobar('fn f(x: fn(Nada) -> Ent) {}').errores[0]?.codigo).toBe('tipo-nada-prohibido');
    expect(comprobar('fn g() {} fn g() {}').errores[0]?.codigo).toBe('nombre-duplicado');
    expect(esNombreNativaSimple('raiz')).toBe(true);
    expect(esNombreNativaSimple('texto')).toBe(false);
  });
});
