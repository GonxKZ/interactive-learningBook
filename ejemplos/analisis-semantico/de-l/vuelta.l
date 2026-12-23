fn principal() {
  var f = fn(n: Ent) -> Ent { devuelve n; };
  f = fn(n: Ent) -> Ent { devuelve f(n) + 1; };
  escribe(texto(f(1)));
}
