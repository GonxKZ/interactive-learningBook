/** Con el MIR que escribió de verdad rustc 1.98 de `muestras/pila.rs`, con sitios y sin ellos. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';
import { textoDeTramo } from '#dominio/evidencia/trozo.ts';
import type { PuntoDeUnArchivo } from './intermedia.ts';
import { leerCodigoDeRust } from './rust-codigo.ts';
import { capaDeMir, comoSinInformacion, origenesDeRust } from './rust.ts';

const muestra = (nombre: string): string =>
  readFileSync(new URL(`muestras/pila.${nombre}`, import.meta.url), 'utf8');
const CODIGO = muestra('rs');
const LIMPIO = muestra('limpio.mir');
const SITUADO = muestra('situado.mir');

const capa = (): readonly string[] => {
  const lineas = capaDeMir(LIMPIO, SITUADO, 'pila.rs', CODIGO);
  if (lineas === null) throw new Error('los dos MIR no son el mismo');
  return lineas.map(({ texto, origenes }) =>
    [texto.trim(), ...origenes.map((tramo) => textoDeTramo(CODIGO, tramo))].join(' ← '),
  );
};
/** De qué código salen las líneas que empiezan así. */
const deLasQue = (empiezan: string): readonly string[] =>
  capa()
    .filter((linea) => linea.startsWith(empiezan))
    .map((linea) => linea.split(' ← ')[1] ?? '');

describe('el MIR', () => {
  it('se enseña tal como lo escribe rustc, sin sus avisos ni los sitios', () => {
    const lineas = capaDeMir(LIMPIO, SITUADO, 'pila.rs', CODIGO)?.map(({ texto }) => texto) ?? [];
    expect(LIMPIO).toContain(lineas.join('\n'));
    expect(lineas[0]).toMatch(/^fn <impl at pila\.rs:2:10: 2:15>::clone\(/u);
  });

  it('cada operación sale de su expresión', () => {
    expect(deLasQue('_8 = Vec::<i32>::len(move _9)')).toEqual(['self.0.len()']);
    expect(deLasQue('_6 = Lt(move _7, move _8)')).toEqual(['i < self.0.len()']);
    expect(deLasQue('_15 = AddWithOverflow(copy _3, const 1_usize)')).toEqual(['i += 1']);
    // Una llave dentro de un texto o de una letra no abre ni cierra nada.
    expect(deLasQue("_23 = const '}' as i32")).toEqual(["'}' as i32"]);
    expect(deLasQue('_9 = core::fmt::rt::Argument::')).toEqual(['{}']);
  });

  it('de lo que lleva un bloque, solo lo que va delante', () => {
    expect(new Set(deLasQue('goto -> bb2;'))).toEqual(
      new Set(['while i < self.0.len() && self.0[i] > corte']),
    );
    expect(deLasQue('switchInt(move _18)')).toEqual(['match self.0.pop()']);
  });

  it('cada función, con su cabecera', () => {
    expect(deLasQue('fn <impl at pila.rs:5:1: 5:10>::saca')).toEqual([
      'pub fn saca(&mut self, tope: i32) -> Option<i32>',
    ]);
    expect(deLasQue('fn suma(')).toEqual(['pub(crate) unsafe extern "C" fn suma(v: &[i32]) -> i32']);
    expect(deLasQue('fn <impl at pila.rs:16:1: 16:19>::drop')).toEqual(['fn drop(&mut self)']);
    // Esta la escribe «#[derive(Clone)]».
    expect(deLasQue('fn <impl at pila.rs:2:10: 2:15>::clone')).toEqual(['Clone']);
    expect(deLasQue('fn Pila(')).toEqual(['', '']);
  });

  it('lo que se destruye al acabar un bloque sale de su llave, y el «return» que nadie escribe, de ningún sitio', () => {
    expect(new Set(deLasQue('drop(_1)'))).toEqual(new Set(['}']));
    expect(new Set(deLasQue('goto -> bb13;'))).toEqual(new Set(['None', '']));
    expect(deLasQue('return;')).not.toContain('}');
  });

  it('de lo que rustc no dice de dónde sale, no se sabe, pero es la misma línea', () => {
    // Lo escribe así al juntar dos bloques, como los de dos bucles seguidos.
    const sinSitio = SITUADO.replaceAll(/(goto -> bb2; +\/\/ scope 2 at ).*$/gmu, '$1no-location');
    expect(sinSitio).not.toBe(SITUADO);
    const lineas = capaDeMir(LIMPIO, sinSitio, 'pila.rs', CODIGO);
    const saltos = lineas
      ?.filter(({ texto }) => texto.trim() === 'goto -> bb2;')
      .map(({ origenes }) => origenes.length);
    expect(saltos).toContain(0);
    expect(lineas?.map(({ texto }) => texto)).toEqual(
      capaDeMir(LIMPIO, SITUADO, 'pila.rs', CODIGO)?.map(({ texto }) => texto),
    );
  });

  it('si con los sitios sale otro, no vale', () => {
    expect(capaDeMir(LIMPIO, SITUADO.replace('Lt(', 'Le('), 'pila.rs', CODIGO)).toBeNull();
    expect(capaDeMir(LIMPIO, SITUADO.split('\n').slice(0, -3).join('\n'), 'pila.rs', CODIGO)).toBeNull();
  });
});

describe('lo que solo sabe dónde empieza', () => {
  const punto = (linea: number, trozo: string, archivo = 'pila.rs'): PuntoDeUnArchivo => {
    const suya = CODIGO.split('\n')[linea - 1] ?? '';
    // La información de depuración cuenta bytes, y en esta línea hay una eñe delante.
    return { archivo, linea, columna: Buffer.byteLength(suya.slice(0, suya.indexOf(trozo))) + 1 };
  };
  const simbolos = new Map([
    ['suma', [punto(1, 'Una', '/rustc/iter.rs'), punto(22, 'v.iter')]],
    ['saca', [{ archivo: 'pila.rs', linea: 6, columna: 0 }]],
    ['de_fuera', [punto(7, 'let', '/rustc/vec.rs')]],
  ]);
  const [sinOptimizar, optimizado] = [false, true].map((optimiza) =>
    origenesDeRust(SITUADO, 'pila.rs', CODIGO, { simbolos, optimiza }),
  );
  const texto = (tramo: Tramo | null | undefined): string | null =>
    tramo ? textoDeTramo(CODIGO, tramo) : null;

  it('es lo mayor que empieza ahí', () => {
    expect(texto(sinOptimizar?.delPunto(punto(7, 'tope * 2'), 'otra'))).toBe('tope * 2');
    expect(texto(sinOptimizar?.delPunto(punto(8, 'self.0.len'), 'otra'))).toBe('self.0.len()');
    expect(texto(sinOptimizar?.delPunto(punto(8, 'i < self'), 'otra'))).toBe('i < self.0.len()');
  });
  it('al optimizar, los saltos de un «&&» se funden: es la condición entera', () => {
    expect(texto(optimizado?.delPunto(punto(8, 'i < self'), 'otra'))).toBe(
      'i < self.0.len() && self.0[i] > corte',
    );
    expect(texto(optimizado?.delPunto(punto(7, 'tope * 2'), 'otra'))).toBe('tope * 2');
  });
  it('una llamada a un método se sitúa en su nombre, y sale de la llamada entera', () => {
    expect(texto(sinOptimizar?.delPunto(punto(22, 'sum()'), 'llama'))).toBe('v.iter().copied().sum()');
    expect(texto(sinOptimizar?.delPunto(punto(22, 'copied()'), 'llama'))).toBe('v.iter().copied()');
  });
  it('lo que hace una macro sale de su llamada', () => {
    expect(texto(sinOptimizar?.delPunto(punto(18, 'println'), 'otra'))).toBe(
      'println!("adiós, {}", self.0.len())',
    );
  });
  it('si solo hay línea, es la función', () => {
    expect(texto(sinOptimizar?.delPunto({ linea: 17, columna: 0 }, 'otra'))).toBe('fn drop(&mut self)');
    expect(texto(sinOptimizar?.delPunto({ linea: 1, columna: 0 }, 'otra'))).toBeNull();
  });
  it('si ahí no empieza nada, se calla', () => {
    expect(texto(sinOptimizar?.delPunto(punto(8, 'hile'), 'otra'))).toBeNull();
    expect(texto(sinOptimizar?.delPunto({ linea: 99, columna: 1 }, 'otra'))).toBeNull();
  });
  it('un símbolo es la función en la que está su primera instrucción', () => {
    expect(texto(sinOptimizar?.delSimbolo('suma'))).toBe(
      'pub(crate) unsafe extern "C" fn suma(v: &[i32]) -> i32',
    );
    expect(texto(sinOptimizar?.delSimbolo('saca'))).toBe('pub fn saca(&mut self, tope: i32) -> Option<i32>');
    expect(sinOptimizar?.delSimbolo('de_fuera')).toBeNull();
    expect(sinOptimizar?.delSimbolo('nadie')).toBeNull();
  });
});

describe('la sintaxis de Rust', () => {
  it('no se confunde con lo que hay en textos, comentarios y letras', () => {
    const codigo = `fn a<'v>(x: &'v str) -> char { let _ = r#"fn b() { "#; '{' } /* fn c() {} */
trait T { fn d(&self); fn e(&self) -> [u8; 2] where Self: Sized { [0; 2] } }`;
    const { funciones } = leerCodigoDeRust(codigo);
    expect(funciones.map(({ desde, cabecera }) => codigo.slice(desde, cabecera))).toEqual([
      "fn a<'v>(x: &'v str) -> char",
      'fn d(&self)',
      'fn e(&self) -> [u8; 2] where Self: Sized',
    ]);
    expect(funciones.map(({ hasta }) => codigo.slice(0, hasta).at(-1))).toEqual(['}', ';', '}']);
  });
  it('en una línea con dos funciones, no se sabe cuál es', () => {
    const { deLaLinea } = leerCodigoDeRust('fn a() {}\nfn b() {} fn c() {}');
    expect(deLaLinea(1)?.nombre).toBe('a');
    expect(deLaLinea(2)).toBeNull();
  });
  it('un bucle con nombre también tiene bloque', () => {
    const codigo = "fn a() { 'fuera: for x in [1] { break 'fuera; } }";
    const { sinBloque } = leerCodigoDeRust(codigo);
    const desde = codigo.indexOf("'fuera");
    const suyo = sinBloque({ desde, hasta: codigo.length - 2 });
    expect(suyo === null ? null : codigo.slice(suyo.desde, suyo.hasta)).toBe("'fuera: for x in [1]");
  });
});

describe('lo que rustc añade al pedirle información', () => {
  it('en el ensamblador, un dato para GDB y otro número en los nombres', () => {
    const [aqui, alli] = ['e0'.repeat(16), 'f1'.repeat(16)];
    const limpio = `main:\n\tpushq\t%rax\n\tleaq\t.Lanon.${aqui}.0(%rip), %rsi\n\tretq\n\t.size\tmain, 9\n`;
    const situado = `main:\n\tpushq\t%rax\n\tmovq\t__rustc_debug_gdb_scripts_section__@GOTPCREL(%rip), %rax\n\t.loc\t1 2 0\n\tmovzbl\t(%rax), %eax\n\tleaq\t.Lanon.${alli}.0(%rip), %rsi\n\tretq\n\t.size\tmain, 9\n\t.type\t__rustc_debug_gdb_scripts_section__,@object\n\t.section\t.debug_gdb_scripts\n__rustc_debug_gdb_scripts_section__:\n\t.asciz\t"x"\n\t.size\t__rustc_debug_gdb_scripts_section__, 34\n`;
    expect(comoSinInformacion(situado, limpio)).toBe(limpio);
    expect(comoSinInformacion(limpio, limpio)).toBe(limpio);
  });
  it('en el LLVM IR, los valores de detrás se numeran como si no estuviera', () => {
    const limpio = `define i32 @main(i32 %0) {\ntop:\n  %1 = sext i32 %0 to i64\n  %2 = add i64 %1, 1\n}\ndefine void @f(i32 %0) {\n  %2 = add i32 %0, 1\n}\n`;
    const situado = `@__rustc_debug_gdb_scripts_section__ = constant [1 x i8] c"x"\ndefine i32 @main(i32 %0) {\ntop:\n  %1 = load volatile i8, ptr @__rustc_debug_gdb_scripts_section__, align 1\n  %2 = sext i32 %0 to i64\n  %3 = add i64 %2, 1\n}\ndefine void @f(i32 %0) {\n  %2 = add i32 %0, 1\n}\n`;
    expect(comoSinInformacion(situado, limpio)).toBe(limpio);
  });
});
