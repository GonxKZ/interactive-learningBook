/**
 * Programas al azar con lo que no sale en los de `generar.ts`: referencias exclusivas a otra referencia, condiciones con
 * `!`, `a += 1` sobre algo prestado y trozos de una estructura que está dentro de otra.
 *
 * Son sentencias ya escritas, puestas en cualquier orden. Todas usan las cuatro variables del principio y las que hayan
 * nacido antes en su bloque.
 */
import { azarDe } from './generar.ts';

export const PRELUDIO_DE_ANIDADOS = `struct P { x: i32, s: String, t: String }
struct N { v: Vec<i32>, p: P }
struct R<'a> { r: &'a i32 }
fn apunta<'a>(a: &mut &'a i32, b: &'a i32) { *a = b; }
fn come(s: String) {}
fn junta(a: String, b: String) {}
`;

const PRINCIPIO = [
  'let mut a = 1;',
  'let mut b = 2;',
  'let mut r = &a;',
  'let mut n = N { v: vec![1], p: P { x: 1, s: String::new(), t: String::new() } };',
];

/** `_` es un nombre nuevo, y `q`, `m`, `t` y `w`, uno que ya haya de esa clase. */
const SENTENCIAS = [
  'let q_ = &mut r;',
  'let q_ = &mut r;',
  'let m_ = &mut a;',
  'let m_ = &mut n.p.x;',
  'let t_: &i32 = r;',
  'let t_ = r;',
  'let t_ = &b;',
  'let w_ = &n;',
  'let w_ = &mut n;',
  'let c_ = R { r: r };',
  'let z_ = &&b;',
  'r = &b;',
  'r = t;',
  'a += 1;',
  'a = a + 1;',
  'b *= 2;',
  'b = 3;',
  'n.p.x -= 1;',
  'n.p.x += n.p.x;',
  '*m += 1;',
  '*q = &b;',
  '*q = t;',
  'apunta(&mut r, r);',
  'apunta(&mut &6, &b);',
  'apunta(q, r);',
  'apunta(q, &7);',
  'apunta(&mut r, t);',
  'w.p.x += 1;',
  'println!("{}", r);',
  'println!("{} {}", m, t);',
  'println!("{}", w.p.s);',
  'println!("{}", q);',
  'println!("{}", n.p.s);',
  'println!("{} {}", n.p.t, n.v.len());',
  'come(n.p.s);',
  'junta(n.p.s, n.p.t);',
  'junta(n.p.t, n.p.t);',
  'drop(n.v);',
  'drop(n.p.t);',
  'drop(n.p);',
  'let k_ = n;',
  'n.p.s = String::new();',
  'n.v = vec![2];',
] as const;
/** Las letras sueltas que no son un campo. */
const USADAS = /(?<!\.)\b[qmtw]\b/gu;
const CONDICIONES = ['a > 1', '!(a > 1)', '!!(b > 1)', '!(a > 1 && b > 2)', '!(a > 1) || b > 2', '!(*r > 1)'];

export function anidadoAlAzar(semilla: number): string {
  const azar = azarDe(semilla);
  const elegir = (cosas: readonly string[]): string => cosas[Math.floor(azar() * cosas.length)] ?? '';
  const lineas = [...PRINCIPIO];
  let cuantos = 0;
  const bloque = (largo: number, nombres: readonly string[], hondo: number): void => {
    const suyos = [...nombres];
    for (let lugar = 0; lugar < largo; lugar++) {
      const suerte = azar();
      if (hondo < 3 && suerte < 0.16) {
        const vuelta = suerte < 0.05;
        lineas.push(`${vuelta ? 'while' : 'if'} ${elegir(CONDICIONES)} {`);
        bloque(1 + Math.floor(azar() * 2), suyos, hondo + 1);
        if (!vuelta && azar() < 0.5) {
          lineas.push('} else {');
          bloque(1 + Math.floor(azar() * 2), suyos, hondo + 1);
        } else if (azar() < 0.2) lineas.push(vuelta ? 'break;' : 'return;');
        lineas.push('}');
        continue;
      }
      const escrita = elegir(SENTENCIAS);
      const que = (clase: string): readonly string[] => suyos.filter((nombre) => nombre.startsWith(clase));
      const usa = [...escrita.matchAll(USADAS)].map(([clase]) => clase);
      const linea = escrita.replaceAll(USADAS, (clase) => elegir(que(clase)));
      // Si todavía no hay ninguna de esa clase, se queda sin escribir.
      if (usa.some((clase) => que(clase).length === 0)) continue;
      const nueva = /^let ([a-z])_/u.exec(linea)?.[1];
      if (nueva === undefined) lineas.push(linea);
      else {
        cuantos += 1;
        suyos.push(`${nueva}${cuantos}`);
        lineas.push(linea.replace('_', String(cuantos)));
      }
    }
  };
  bloque(4 + Math.floor(azar() * 7), [], 1);
  return `${PRELUDIO_DE_ANIDADOS}fn f() {\n${lineas.join('\n')}\n}\n`;
}
