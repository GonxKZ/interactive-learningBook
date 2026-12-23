fn divide(a: Ent, b: Ent) -> Texto {
  var r = a;
  var q = 0;
  para vuelta en 0..a / 2 {
    si r >= b { r = r - b; q = q + 1; }
  }
  devuelve texto(q) ++ " y sobran " ++ texto(r);
}
