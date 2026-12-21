// Dos funciones con el mismo cuerpo. La segunda promete que n no está dentro de v.
void sumar(int *v, int *n, int cuantos) {
  for (int i = 0; i < cuantos; i++) {
    v[i] += *n;
  }
}

void sumar_aparte(int *restrict v, int *restrict n, int cuantos) {
  for (int i = 0; i < cuantos; i++) {
    v[i] += *n;
  }
}
