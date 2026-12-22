// La tabla de los cuadrados, del 0 al 1023. Solo están escritos los primeros,
// porque aquí lo que importa es cuánto ocupa y dónde.
int cuadrados[1024] = {0, 1, 4, 9, 16, 25};

int cuadrado(int n) {
  return cuadrados[n];
}
