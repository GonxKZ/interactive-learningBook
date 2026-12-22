// El mismo cuerpo dos veces. La segunda promete que n no está en v.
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
