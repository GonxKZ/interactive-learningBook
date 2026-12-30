fn contador(nombre: Texto) -> fn() -> Texto {
  var n = 0;
  devuelve fn() -> Texto {
    n = n + 1;
    devuelve nombre ++ ": " ++ texto(n);
  };
}
fn principal() {
  sea portada = contador("portada");
  para i en 0..3 {
    sea frase = portada();
    escribe(frase);
  }
  sea n = 7;
  escribe(texto(n));
}
