/** Un programa que usa todo lo que tienen que saber hacer los traductores. No hace falta que sirva para nada. */
export const COMPLETO = `estructura Caja { llena: Bool, peso: Num, abre: fn(Ent) -> Ent, año: Ent }
sea DOBLE = fn(n: Ent) -> Ent { devuelve n + n; };
sea ENTRE = 7 / 2;
fn cuentas(a: Ent, b: Ent) -> Ent {
  var r = a - b * 3;
  r = -r / b % 5;
  devuelve abs(r) + min(a, b) - max(a, b);
}
fn reales(x: Num, y: Num) -> Num {
  sea a = -x + y * 0.1 - 2.5 / x % y;
  devuelve min(abs(a), raiz(x)) + max(suelo(y), num(ent(x)));
}
fn textos(t: Texto, b: Bool, x: Num, n: Ent) -> Texto {
  si t == "" o t != "á" ++ t { escribe(texto(b) ++ texto(x)); }
  devuelve texto(t) ++ texto(n);
}
fn ordenes(a: Ent, x: Num, b: Bool) -> Bool {
  sea e = a == 1 o a != 2 o a < 3 o a <= 4 o a > 5 o a >= 6;
  sea n = x == 1.0 y x != 2.0 y x < 3.0 y x <= 4.0 y x > 5.0 y x >= 6.0;
  devuelve e == n y no (b != cierto);
}
fn ramas_vacias() { si cierto { } sino { } devuelve; }
fn ramas(a: Ent) -> Ent {
  si a < 0 { devuelve 0; } sino si a < 1 { ramas_vacias(); } sino { devuelve 2; }
  si a > 7 { devuelve 1; } sino { devuelve 3; }
}
fn bucles(tope: Ent) -> fn() -> Ent {
  var suma = 0;
  para i en 0..tope { para i en i..tope { suma = suma + i; } }
  para i en 0..1 { sea suma = i; devuelve fn() -> Ent { devuelve suma; }; }
  devuelve fn() -> Ent { suma = suma + 1; sea dentro = fn() -> Ent { devuelve suma; }; devuelve dentro(); };
}
fn ent_de(n: Ent) -> Ent { devuelve n; }
fn valores(f: fn(Num) -> Num, c: Caja) -> Ent {
  sea otra = c con { llena: no c.llena, abre: DOBLE };
  sea nueva = Caja { año: otra.año, abre: ent_de, peso: f(c.peso), llena: falso };
  sea g = raiz;
  g(nueva.peso);
  devuelve nueva.abre(1);
}
regla quieta(p: Particula, dt: Num) -> Particula { devuelve p con { x: LADO - RADIO, edad: p.edad }; }
fn principal() { bucles(3)(); valores(fn(x: Num) -> Num { devuelve x; }, Caja { llena: cierto, peso: 1.0, abre: DOBLE, año: 3 }); }
`;
