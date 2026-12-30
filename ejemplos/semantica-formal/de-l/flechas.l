fn suma(n: Ent) -> Ent {
  // n >= 0
  var s = 0;
  // s == 0
  para i en 0..n {
    // s es la suma de los números menores que i
    s = s + i;
    // s es la suma de los números menores que i + 1
  }
  // s es la suma de los números menores que n
  devuelve s;
}
