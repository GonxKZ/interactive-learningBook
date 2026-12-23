fn reparto(total: Ent, amigos: Ent) -> fn(Ent) -> Ent {
  sea parte = total / amigos;
  si total % amigos == 0 {
    sea justo = parte;
    devuelve fn(quien: Ent) -> Ent { devuelve justo; };
  }
  sea sobra = total % amigos;
  sea uno = parte + 1;
  devuelve fn(quien: Ent) -> Ent {
    si quien < sobra { devuelve uno; }
    devuelve parte;
  };
}
