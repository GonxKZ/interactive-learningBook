/**
 * Programas de Rust escritos a mano, uno por cada cosa que la mesa tiene que saber. Los que caben dentro de `main` van
 * en una línea, y se parten por los puntos y coma al usarlos. Lo que `rustc` dice de cada uno está en `realidad.json`.
 */

/** Lo que tienen a mano los programas de `EN_MAIN`. */
export const DECLARACIONES = `struct P { x: i32, s: String, t: String }
struct R<'a> { r: &'a i32 }
struct M<'a> { m: &'a mut Vec<i32> }
fn ver(r: &String) {}
fn cambia(v: &mut Vec<i32>, n: usize) {}
fn dos(a: &mut i32, b: &mut i32) {}
fn primero(v: &Vec<i32>) -> &i32 { &v[0] }
fn elige<'a>(a: &'a i32, b: &'a i32) -> &'a i32 { if *a > *b { return a; } b }
fn come(s: String) {}
fn hueco(v: &mut Vec<i32>) -> &mut i32 { &mut v[0] }
`;

const EN_MAIN = [
  'let mut v = vec![1, 2]; let r = &v[0]; v.push(3); println!("{}", r);',
  'let mut v = vec![1, 2]; let r = &v[0]; println!("{}", r); v.push(3);',
  'let mut v: Vec<usize> = Vec::new(); v.push(v.len());',
  'let mut v = vec![1, 2]; let n = v.len(); v[n - 1] = 5;',
  'let mut v = vec![1, 2]; v[v.len() - 1] = 5;',
  'let r; { let x = 5; r = &x; } println!("{}", r);',
  'let r: &i32; { let x = 5; r = &x; } println!("{}", r);',
  'let s = String::from("a"); let t = s; println!("{}", s);',
  'let s = String::from("a"); let r = &s; let t = s; println!("{}", r);',
  'let s = String::from("a"); let r = &s; drop(s); println!("{}", r);',
  'let mut s = String::from("a"); let r = &s; s = String::from("b"); println!("{}", r);',
  'let mut s = String::from("a"); let r = &mut s; let q = &mut s; r.push_str("x"); q.push_str("y");',
  'let mut s = String::from("a"); let r = &mut s; let q = &s; r.push_str("x"); println!("{}", q);',
  'let s = String::from("a"); s.push_str("b");',
  'let s = String::from("a"); s.push_str("b"); s.push_str("c");',
  'let s = String::from("a"); let r = &mut s; r.push_str("b");',
  'let x = 1; x = 2; println!("{}", x);',
  'let x; x = 2; println!("{}", x);',
  'let x: i32; println!("{}", x);',
  'let x: i32; if true { x = 1; } println!("{}", x);',
  'let mut x = 1; let r = &mut x; x = 2; *r = 3;',
  'let mut x = 1; let r = &mut x; let y = x; *r = 3;',
  'let mut x = 1; let r = &mut x; println!("{}", x); *r = 3;',
  'let mut x = 1; let r = &x; x = 2; println!("{}", r);',
  'let mut v = vec![1]; cambia(&mut v, v.len());',
  'let mut v = vec![1]; let w = &mut v; cambia(w, w.len());',
  'let mut a = 1; dos(&mut a, &mut a);',
  'let mut p = P { x: 1, s: String::from("a"), t: String::from("b") }; let a = &mut p.s; let b = &mut p.t; a.push_str("x"); b.push_str("y");',
  'let mut p = P { x: 1, s: String::from("a"), t: String::from("b") }; let a = &mut p.s; let b = &p; a.push_str("x"); println!("{}", b.t);',
  'let p = P { x: 1, s: String::from("a"), t: String::from("b") }; let s = p.s; println!("{}", p.t); println!("{}", p.x);',
  'let p = P { x: 1, s: String::from("a"), t: String::from("b") }; let s = p.s; let q = p;',
  'let p = P { x: 1, s: String::from("a"), t: String::from("b") }; let s = p.s; println!("{}", p.s);',
  'let p = P { x: 1, s: String::from("a"), t: String::from("b") }; p.x = 2;',
  'let mut p = P { x: 1, s: String::from("a"), t: String::from("b") }; let s = p.s; p.s = String::from("c"); let q = p;',
  'let v = vec![String::from("a")]; let s = v[0];',
  'let v = vec![String::from("a")]; let s = &v[0]; let t = *s;',
  'let v = vec![1, 2]; let a = v[0]; println!("{}", a);',
  'let r = primero(&vec![1, 2]); println!("{}", r);',
  'let r = &vec![1, 2]; println!("{}", r[0]);',
  'let r: &i32; { let v = vec![1]; r = primero(&v); } println!("{}", r);',
  'let a = 1; let r; { let b = 2; r = elige(&a, &b); } println!("{}", r);',
  'let a = 1; let r; { let b = 2; r = elige(&a, &b); println!("{}", r); }',
  'let s = String::from("a"); let mut i = 0; while i < 3 { come(s); i += 1; }',
  'let s = String::from("a"); let mut i = 0; while i < 3 { come(s); break; }',
  'let mut s = String::from("a"); let mut i = 0; while i < 3 { come(s); s = String::from("b"); i += 1; } println!("{}", s);',
  'let mut v = vec![1]; let mut i = 0; let mut r = &v[0]; while i < 3 { println!("{}", r); v.push(1); i += 1; }',
  'let mut v = vec![1]; let h = hueco(&mut v); *h = 3; v.push(1);',
  'let mut v = vec![1]; let h = hueco(&mut v); v.push(1); *h = 3;',
  'let mut v = vec![1]; let m = M { m: &mut v }; m.m.push(3); println!("{}", v[0]);',
  'let mut v = vec![1]; let m = M { m: &mut v }; println!("{}", v[0]); m.m.push(3);',
  'let x = 1; let r = R { r: &x }; let q = R { r: r.r }; println!("{}", *q.r + *r.r);',
  'let b = Box::new(String::from("a")); let s = *b; println!("{}", b);',
  'let mut b = Box::new(1); let r = &*b; b = Box::new(2); println!("{}", r);',
  'let mut b = Box::new(1); let r = &mut *b; *b = 2; *r = 3;',
  'let r; { let b = Box::new(1); r = &*b; } println!("{}", r);',
  'let s = String::from("a"); let r = &s; ver(r); ver(&s); println!("{}", s.len());',
  'let mut a = 1; let mut b = 2; let mut r = &mut a; *r = 3; r = &mut b; a = 5; *r = 4;',
  'let mut a = 1; let r = &mut a; let q = &mut *r; *q = 2; *r = 3;',
  'let mut a = 1; let r = &mut a; let q = &mut *r; *r = 3; *q = 2;',
  'let mut a = 1; let r = &mut a; let q = r; *q = 2; *r = 3;',
  'let mut a = 1; let r = &mut a; let q: &mut i32 = r; *q = 2; *r = 3;',
  'let a = &1; let b: &\'static i32 = &2; println!("{}", *a + *b);',
  'let mut v = vec![String::from("a")]; let r = &mut v[0]; r.push_str("b"); v.push(String::from("c"));',
  'let mut v = vec![String::from("a")]; v[0].push_str("b"); v[0] = String::from("c"); let n = v[0].len();',
  'let mut v = vec![1]; if v.len() > 0 && v[0] == 1 { v.push(2); }',
  'let s = String::from("a"); let c = s.clone(); come(s); println!("{}", c);',
  'let mut s = String::from("a"); s = s; println!("{}", s);',
  'let mut v: Vec<&String> = Vec::new(); { let s = String::from("a"); v.push(&s); } println!("{}", v.len());',
  'let mut v: Vec<&String> = Vec::new(); { let s = String::from("a"); v.push(&s); }',
  'let s = String::from("a"); if s.len() > 1 { drop(s); } else { println!("{}", s); } println!("{}", s);',
  'let mut x = 1; loop { let r = &mut x; *r += 1; if *r > 3 { break; } }',
  'let mut x = 1; let r = &x; let q = r; x += 1; println!("{}", q);',
  // Por qué camino se llega: las vueltas, el `else` y lo que no ha tenido valor nunca.
  'let s = String::from("a"); while true { println!("{}", s); come(s); }',
  'let s = String::from("a"); while true { come(s); println!("{}", s); }',
  'let s: String; while true { come(s); }',
  'let s = String::from("a"); drop(s); loop { println!("{}", s); if true { come(s); } println!("{}", s); break; }',
  'let s = String::from("a"); if true { come(s); } else { come(s); } println!("{}", s); println!("{}", s);',
  'let s = String::from("a"); drop(s); if true { println!("{}", s); } else { println!("{}", s); }',
  'let v: Vec<i32>; v.push(1);',
  'let p = P { x: 1, s: String::from("a"), t: String::from("b") }; drop(p); if true { come(p.s); } let r = &p;',
  'let mut p = P { x: 1, s: String::from("a"), t: String::from("b") }; drop(p); p.x = 2;',
  'let mut v = vec![1]; let m = M { m: &mut v }; let n = m; m.m.push(1); m.m.push(2);',
  'let r = &(1 + 2); let q = elige(&3, &(4 * 5)); println!("{} {}", r, q);',
  'let n = 1; let q; { q = &(n + 2); } println!("{}", q);',
];
const ENTEROS = [
  "fn f() -> &'static i32 { let x = 1; &x }",
  "fn f() -> &'static i32 { let x = 1; let r = &x; r }",
  'fn f<\'a>() -> &\'a String { let s = String::from("a"); return &s; }',
  "fn f<'a>(a: &'a i32, b: &'a i32) -> &'a i32 { let c = 1; &c }",
  "fn f<'a, 'b>(a: &'a i32, b: &'b i32) -> &'a i32 { b }",
  "fn f<'a>(a: &'a i32, b: &i32) -> &'a i32 { b }",
  "fn f<'a>(a: &'a i32, b: &i32) -> &'a i32 {\n let r = b;\n r }",
  'fn f(a: &i32, b: &i32) -> &i32 { a }',
  'fn f(s: String) -> &String { &s }',
  "fn f<'a>(s: String) -> &'a String { &s }",
  'fn f(a: &i32) -> &i32 { a }',
  'fn f(a: &mut Vec<i32>) -> &mut i32 { a.push(1); &mut a[0] }',
  'fn f(a: &mut Vec<i32>) -> &i32 { let r = &a[0]; a.push(1); r }',
  'fn f(a: &mut Vec<i32>) -> &i32 {\n if a.len() > 0 {\n let r = &a[0];\n return r; }\n a.push(1);\n &a[0] }',
  'fn f(a: &Vec<i32>) { a.push(1); }',
  'fn f(a: &mut i32) { a = a; }',
  'fn f(mut a: Vec<i32>) -> Vec<i32> { let r = &mut a; r.push(1); a }',
  'fn f(a: Vec<i32>) -> i32 { a[0] }',
  'fn f(v: &mut Vec<&i32>, x: &i32) { v.push(x); }',
  "fn f<'a>(v: &mut Vec<&'a i32>, x: &'a i32) { v.push(x); }",
  "fn f<'a>(v: &mut Vec<&'a i32>, x: &i32) { v.push(x); }",
  "fn f<'a>(v: &mut Vec<&'a i32>) { let x = 1; v.push(&x); }",
  'struct R { r: &i32 }',
  "struct R<'a> { r: &'a i32 }\nfn f(x: &i32) -> R { R { r: x } }",
  "struct R<'a> { r: &'a i32 }\nfn f<'a>() -> R<'a> { let x = 1; R { r: &x } }",
  "struct R<'a> { r: &'a mut i32 }\nfn f<'a, 'b>(x: &'b mut R<'a>) -> &'a mut i32 { x.r }",
  "struct R<'a> { r: &'a i32 }\nfn f<'a, 'b>(x: &'b R<'a>) -> &'a i32 { x.r }",
  "fn f<'a>(x: &'b i32) {}",
  'fn f(x: &mut String) -> String { *x }',
  "fn f(x: &i32) { let r: &'static i32 = x; }",
  "fn g(x: &'static i32) {}\nfn f(x: &i32) { g(x); }",
  "fn g(x: &'static i32) {}\nfn f() { let x = 1; g(&x); }",
  "fn f<'a>(v: &mut Vec<&'a i32>, mut p: P<'a>) { v.push(&p.x); p = P { x: 1, r: &7 }; }\nstruct P<'a> { x: i32, r: &'a i32 }",
  'fn f(mut a: Vec<i32>, r: &mut Vec<i32>) { r = &mut a; }',
  "fn f(a: Vec<i32>) -> &'static mut Vec<i32> { return &mut a; }",
  "fn f<'a, 'b>(a: &'a i32, b: &'b i32, c: &i32) -> &'b i32 {\n if *a > 1 { return c; }\n a }",
  "fn f<'a>(mut p: &'a String) -> &'a String {\n let s = &mut String::from(\"a\");\n p = &*s;\n &*s }",
];

/** Un programa de `EN_MAIN` como lo escribiría cualquiera: una sentencia por línea. */
const repartir = (cuerpo: string): string =>
  cuerpo.replaceAll('; ', ';\n').replaceAll(/\{ (?=[a-z*]+(?: |\(|\.|;))/gu, '{\n');

export const CASOS: readonly string[] = [
  ...EN_MAIN.map((cuerpo) => `${DECLARACIONES}fn main() {\n${repartir(cuerpo)}\n}`),
  ...ENTEROS,
];
