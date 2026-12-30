import { describe, expect, it } from 'vitest';
import { instanciar } from '../../../ui/lenguaje-l/instanciar-wasm.ts';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { CONDICIONES, type Particula } from '../anfitrion.ts';
import * as PROGRAMAS from '../programas.ts';
import { abrirCaja } from './ejecutar-wasm.ts';
import { bytesDe, emitirWasm, escribirFuncionWasm, type ModuloWasm } from './emisor-wasm.ts';
import { glosarWasm } from './glosas-wasm.ts';

const deFuncion = (modulo: ModuloWasm, nombre: string): string => {
  const funcion = modulo.funciones.find((una) => una.nombre === nombre);
  return funcion === undefined ? '' : escribirFuncionWasm(funcion);
};
const PARADA: Particula = { id: 1n, x: 0, y: 0, vx: 0, vy: 0, edad: 0n };

describe('lo que sale del emisor de WebAssembly', () => {
  it('una regla', () => {
    const modulo = emitirWasm(comprobar(PROGRAMAS.REGLAS));
    expect(deFuncion(modulo, 'suelo')).toMatchInlineSnapshot(`
      "(func $suelo (param $entorno i32) (param $p i32) (param $dt f64) (result i32)
        (local $t_i32 i32)
        (local $t_i32.2 i32)
        local.get $p
        f64.load offset=16
        global.get $radio
        f64.lt
        if
          local.get $p
          local.set $t_i32.2
          i32.const 48
          call $pide
          local.set $t_i32
          local.get $t_i32
          local.get $t_i32.2
          i64.load offset=0
          i64.store offset=0
          local.get $t_i32
          local.get $t_i32.2
          i64.load offset=8
          i64.store offset=8
          local.get $t_i32
          local.get $t_i32.2
          i64.load offset=16
          i64.store offset=16
          local.get $t_i32
          local.get $t_i32.2
          i64.load offset=24
          i64.store offset=24
          local.get $t_i32
          local.get $t_i32.2
          i64.load offset=32
          i64.store offset=32
          local.get $t_i32
          local.get $t_i32.2
          i64.load offset=40
          i64.store offset=40
          local.get $t_i32
          global.get $radio
          f64.store offset=16
          local.get $t_i32
          local.get $p
          f64.load offset=32
          f64.neg
          global.get $REBOTE
          f64.mul
          f64.store offset=32
          local.get $t_i32
          return
        end
        local.get $p
        return
        unreachable
      )"
    `);
  });

  it('un `para`, un `y` y una variable que comparten dos funciones', () => {
    const modulo = emitirWasm(
      comprobar(`fn f(n: Ent) -> Ent {
  var suma = 0;
  sea apunta = fn(k: Ent) { suma = suma + k; };
  para i en 0..n { si i > 2 y i < 9 { apunta(i); } }
  devuelve suma;
}`),
    );
    expect(deFuncion(modulo, 'f')).toMatchInlineSnapshot(`
      "(func $f (param $entorno i32) (param $n i64) (result i64)
        (local $t_i64 i64)
        (local $suma.celda i32)
        (local $t_i32 i32)
        (local $apunta i32)
        (local $i.cuenta i64)
        (local $i.limite i64)
        (local $i i64)
        i64.const 0
        local.set $t_i64
        i32.const 8
        call $pide
        local.tee $suma.celda
        local.get $t_i64
        i64.store offset=0
        i32.const 16
        call $pide
        local.tee $t_i32
        i32.const 16
        i32.store offset=0
        local.get $t_i32
        i32.const 5
        i32.store offset=4
        local.get $t_i32
        local.get $suma.celda
        i32.store offset=8
        local.get $t_i32
        local.set $apunta
        i64.const 0
        local.set $i.cuenta
        local.get $n
        local.set $i.limite
        block
          loop
            local.get $i.cuenta
            local.get $i.limite
            i64.ge_s
            br_if 1
            i32.const 4
            i32.const 3
            call $gasta
            local.get $i.cuenta
            local.set $i
            local.get $i
            i64.const 2
            i64.gt_s
            if (result i32)
              local.get $i
              i64.const 9
              i64.lt_s
            else
              i32.const 0
            end
            if
              local.get $apunta
              local.tee $t_i32
              local.get $i
              i32.const 4
              global.set $linea
              i32.const 39
              global.set $columna
              local.get $t_i32
              i32.load offset=4
              if
                local.get $t_i32
                i32.load offset=4
                i32.const 4
                i32.const 39
                call $abre
              end
              local.get $t_i32
              i32.load offset=0
              call_indirect (param i32 i64)
              global.get $niveles
              local.get $t_i32
              i32.load offset=4
              i32.add
              global.set $niveles
            end
            local.get $i.cuenta
            i64.const 1
            i64.add
            local.set $i.cuenta
            br 0
          end
        end
        local.get $suma.celda
        i64.load offset=0
        return
        unreachable
      )"
    `);
  });

  it('las secciones, una detrás de otra, son el módulo entero', () => {
    const modulo = emitirWasm(comprobar(PROGRAMAS.HOLA));
    const bytes = bytesDe(modulo);
    expect(WebAssembly.validate(bytes)).toBe(true);
    expect(Array.from(bytes.slice(0, 8))).toEqual([0, 97, 115, 109, 1, 0, 0, 0]);
    expect(modulo.secciones.map(({ bytes: suyos }) => suyos.length).reduce((a, b) => a + b)).toBe(
      bytes.length,
    );
  });

  it('un texto que se repite se guarda una vez', () => {
    const { textos } = emitirWasm(
      comprobar('fn principal() { escribe("hola"); escribe("hola"); escribe("cierto"); }'),
    );
    expect(textos).toEqual(['falso', 'cierto', 'hola']);
  });
});

describe('las explicaciones de cada instrucción', () => {
  const explicar = (fuente: string, nombre: string): readonly string[] => {
    const { instrucciones = [] } =
      emitirWasm(comprobar(fuente)).funciones.find((una) => una.nombre === nombre) ?? {};
    const glosas = glosarWasm(instrucciones);
    return instrucciones.map(({ texto }, lugar) => `${texto} · ${glosas[lugar] ?? ''}`);
  };

  it('dicen a quién se le da cada número', () => {
    expect(explicar('fn f(a: Ent) -> Ent { devuelve a * 3; }', 'f')).toEqual([
      'local.get $a · Pone en la pila lo que vale `a`.',
      'i64.const 3 · Pone `3` en la pila.',
      'i32.const 1 · La línea del programa, por si hay que avisar de un fallo.',
      'i32.const 34 · La columna, por si hay que avisar de un fallo.',
      'call $mul · Multiplica los dos enteros con `mul`, una función del propio módulo que mira si el resultado cabe, porque WebAssembly no avisa.',
      'return · Vuelve a quien ha llamado, con lo que haya encima de la pila.',
      'unreachable · Aquí no se llega nunca. Si se llegara, el módulo se pararía.',
      'end · Cierra el último bloque abierto.',
    ]);
  });

  it('de los saltos de un `para`, dicen adónde van', () => {
    const lineas = explicar('fn f() { para i en 0..3 { escribe(texto(i)); } }', 'f');
    expect(lineas.filter((linea) => linea.startsWith('br'))).toEqual([
      'br_if 1 · Si el valor de encima no es cero, sale del bucle. El 1 nombra el bloque que lo rodea.',
      'br 0 · Vuelve al principio del bucle. El 0 nombra el bloque de más adentro.',
    ]);
  });

  it('no confunden una función del programa con la del módulo que se llama igual', () => {
    const lineas = explicar(
      'fn suma(a: Ent, b: Ent) -> Ent { devuelve a + b; }\nfn dos() -> Ent { devuelve suma(1, 1); }',
      'dos',
    );
    expect(lineas).toContain('call $suma · Llama a `suma` con los valores de encima y deja lo que devuelva.');
    expect(lineas).toContain('i32.const 5 · Los niveles que va a ocupar en la pila de llamadas.');
  });
});

describe('una caja con muchas partículas', () => {
  const muchas = Array.from({ length: 5000 }, (_, id) => ({ ...PARADA, id: BigInt(id), y: 50 }));

  it('cabe aunque no quepa en la memoria con la que empieza el módulo', () => {
    const caja = abrirCaja(instanciar, comprobar(PROGRAMAS.REGLAS), muchas);
    expect(caja.avanzar(1)).toEqual({ acabado: true, salida: [], fallos: [], gastado: 15_000 });
    expect(caja.leer(4999)).toEqual({
      id: 4999n,
      x: 0,
      y: Math.fround(50 + Math.fround(-9.8)),
      vx: 0,
      vy: Math.fround(-9.8),
      edad: 1n,
    });
    const casillas = caja.casillas();
    expect(casillas).toHaveLength(30_000);
    expect(casillas[6 * 4999 + 4]).toBe(Math.fround(-9.8));
  });

  it('se detiene al gastar el tope y sigue por la que toca', () => {
    const caja = abrirCaja(instanciar, comprobar(PROGRAMAS.REGLAS), muchas.slice(0, 3));
    expect([0, 1, 2].map(() => caja.avanzar(1, 3).acabado)).toEqual([false, false, true]);
    expect([0, 1, 2].map((cual) => caja.leer(cual).edad)).toEqual([1n, 1n, 1n]);
  });

  it('una regla que guarda algo entre llamadas empieza siempre igual', () => {
    const cuenta = `fn contador() -> fn() -> Ent {
  var va = 0;
  devuelve fn() -> Ent { va = va + 1; devuelve va; };
}
sea siguiente = contador();
regla cuenta(p: Particula, dt: Num) -> Particula { devuelve p con { edad: siguiente() }; }`;
    const caja = abrirCaja(instanciar, comprobar(cuenta), muchas.slice(0, 2));
    caja.avanzar(1);
    caja.avanzar(1);
    expect([caja.leer(0).edad, caja.leer(1).edad]).toEqual([1n, 1n]);
  });

  it('la partícula que falla se queda como estaba y las demás siguen', () => {
    const divide = `regla baja(p: Particula, dt: Num) -> Particula { devuelve p con { y: 1.0 }; }
regla divide(p: Particula, dt: Num) -> Particula { devuelve p con { edad: 6 / p.id }; }`;
    const caja = abrirCaja(instanciar, comprobar(divide), muchas.slice(0, 3));
    expect(caja.avanzar(1)).toEqual({
      acabado: true,
      salida: [],
      fallos: [
        {
          regla: 'divide',
          id: 0n,
          fallo: { clase: 'division-por-cero', sitio: { linea: 2, columna: 77 } },
        },
      ],
      gastado: 6,
    });
    expect([0, 1, 2].map((cual) => [caja.leer(cual).y, caja.leer(cual).edad])).toEqual([
      [1, 0n],
      [1, 6n],
      [1, 3n],
    ]);
  });

  it('cambiar el `id` es un fallo, en el nombre de la regla', () => {
    const cambia = 'regla cambia(p: Particula, dt: Num) -> Particula { devuelve p con { id: 7 }; }';
    const caja = abrirCaja(instanciar, comprobar(cambia), [PARADA], CONDICIONES);
    expect(caja.avanzar(1).fallos).toEqual([
      { regla: 'cambia', id: 1n, fallo: { clase: 'id-cambiado', sitio: { linea: 1, columna: 7 } } },
    ]);
    expect(caja.leer(0)).toEqual(PARADA);
  });

  it('si el programa falla al cargarse, no se mueve ninguna', () => {
    const falla =
      'sea a = 1 / 0;\nregla baja(p: Particula, dt: Num) -> Particula { devuelve p con { y: 1.0 }; }';
    const caja = abrirCaja(instanciar, comprobar(falla), [PARADA]);
    expect(caja.inicio.fallo).toEqual({ clase: 'division-por-cero', sitio: { linea: 1, columna: 11 } });
    expect(caja.avanzar(1)).toEqual({ acabado: true, salida: [], fallos: [], gastado: 0 });
    expect(caja.leer(0)).toEqual(PARADA);
  });
});
