/**
 * Programas que compilan, para comparar en qué orden destruye sus textos el instrumento y en cuál los destruye `rustc`.
 * Lo que hace `rustc` con cada uno está en `realidad.json`.
 */
const enMain = (cuerpo: string): string => `fn main() {\n${cuerpo}\n}`;
const FUNCIONES = `struct Nota { titulo: String, texto: String }
fn guardar(texto: String) { println!("{}", texto); }
fn pasar(texto: String) -> String { texto }
fn elegir(_primero: String, segundo: String) -> String { segundo }
fn hacer() -> String { let nueva = String::from("nueva"); let _otra = String::from("otra"); nueva }
fn mira(texto: &String) -> usize { texto.len() }
fn una(si: bool) -> String { let a = String::from("a"); let b = String::from("b"); if si { a } else { b } }
fn pronto(si: bool) { let a = String::from("a"); if si { let b = String::from("b"); return; } let c = String::from("c"); }
fn larga<'a>(a: &'a str, b: &'a str) -> &'a str { if a.len() >= b.len() { a } else { b } }
`;
const EN_MAIN = [
  // Los del capítulo.
  'let a = String::from("sol"); let b = String::from("mar");',
  'let a = String::from("sol"); let b = String::from("mar"); drop(a);',
  'let a = String::from("sol"); let b = String::from("mar"); { let _c = a; }',
  'let mut a = String::from("sol"); let b = String::from("mar"); a = String::from("luz");',
  'let a = String::from("sol"); let b = String::from("mar"); let c = a;',
  'let a = String::from("sol"); let b = String::from("mar"); let a = String::from("luz");',
  'let mut tres = String::from("tres"); let uno = String::from("uno"); let dos = String::from("dos"); tres = elegir(uno, dos); println!("{}", tres);',
  // Llamadas.
  'let a = String::from("a"); guardar(a); let b = String::from("b");',
  'let a = String::from("a"); let b = pasar(a); let c = String::from("c");',
  'let a = pasar(pasar(String::from("a"))); guardar(String::from("b"));',
  'let a = hacer(); let b = hacer();',
  'hacer(); let a = String::from("a");',
  'let a = String::from("a"); let n = mira(&a) + mira(&String::from("temporal")); let b = String::from("b");',
  'let x = una(true); let y = una(false);',
  'pronto(true); pronto(false);',
  'elegir(String::from("a"), String::from("b")); let c = String::from("c");',
  'let a = String::from("larga"); let r; { let b = String::from("b"); r = larga(&a, "x"); } println!("{}", r);',
  // Ramas y vueltas.
  'let n = 1; let a = String::from("a"); if n > 0 { drop(a); } let b = String::from("b");',
  'let n = 1; let a = String::from("a"); if n > 5 { drop(a); } let b = String::from("b");',
  'let mut n = 0; while n < 3 { let a = String::from("dentro"); n += 1; if n == 2 { continue; } let b = String::from("fin"); }',
  'let mut n = 0; loop { let a = String::from("dentro"); n += 1; if n > 1 { break; } let b = String::from("fin"); } let c = String::from("c");',
  'let mut a = String::from("cero"); let mut n = 0; while n < 2 { a = String::from("otra"); n += 1; }',
  'let n = 2; let t; if n == 1 { t = String::from("uno"); } else if n == 2 { t = String::from("dos"); } else { t = String::from("tres"); } let z = String::from("z");',
  // Unos dentro de otros.
  'let v = vec![String::from("a"), String::from("b"), String::from("c")]; let d = String::from("d");',
  'let a = String::from("a"); let b = String::from("b"); let v = vec![b, a]; let c = String::from("c");',
  'let mut v = vec![String::from("a"), String::from("b")]; v.push(String::from("c")); let s = v.remove(0); let z = String::from("z");',
  'let mut v = vec![String::from("a"), String::from("b")]; v.remove(1); v.insert(0, String::from("c")); let z = String::from("z");',
  'let mut v = vec![String::from("a"), String::from("b")]; v.clear(); v.push(String::from("c"));',
  'let mut v = vec![String::from("a"), String::from("b")]; v[0] = String::from("c");',
  'let n = Nota { texto: String::from("texto"), titulo: String::from("titulo") }; let z = String::from("z");',
  'let n = Nota { texto: String::from("texto"), titulo: String::from("titulo") }; let t = n.titulo; let z = String::from("z");',
  'let mut n = Nota { texto: String::from("texto"), titulo: String::from("titulo") }; let t = n.titulo; n.titulo = String::from("nuevo"); drop(n);',
  'let mut n = Nota { texto: String::from("texto"), titulo: String::from("titulo") }; n.texto = String::from("nuevo"); guardar(n.titulo);',
  'let c = Box::new(String::from("a")); let d = c; let s = *d; let z = String::from("z");',
  'let mut c = Box::new(String::from("a")); *c = String::from("b"); let z = String::from("z");',
  'let v = vec![vec![String::from("a")], vec![String::from("b"), String::from("c")]]; let w = v;',
  // Copias, clones y referencias.
  'let a = String::from("a"); let b = a.clone(); let c = b.to_string(); drop(b);',
  'let mut a = String::from("a"); a.push_str("b"); let r = &mut a; r.push_str("c"); let z = String::from("z");',
  'let a = String::from("a"); let r = &a; println!("{} {r}", r.len()); let z = a;',
  'let r = &String::from("alargada"); let z = String::from("z"); println!("{}", r);',
  'let n = String::from("temporal").len(); let a = String::from("a");',
  'println!("{}", String::from("temporal")); let a = String::from("a");',
  'let a = String::new(); let b = String::from(&String::from("copia")); let c = String::from("c");',
  'let v = vec![String::from("a"), String::from("b")]; let w = v.clone(); drop(v);',
  'let a = String::from("a"); let b; b = a; let c = String::from("c");',
  'let a = String::from("a"); { let b = String::from("b"); { let c = b; let d = String::from("d"); } let e = String::from("e"); }',
];
export const PROGRAMAS: readonly string[] = EN_MAIN.map(
  (cuerpo) => `${FUNCIONES}${enMain(cuerpo.replaceAll('; ', ';\n'))}`,
);
