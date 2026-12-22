void sumar(int *v, int *n, int cuantos) {
  for (int i = 0; i < cuantos; i++) {
    v[i] += *n;
  }
}

void sumar_aparte(int *restrict w, int *restrict m, int cuantos) {
  for (int k = 0; k < cuantos; k++) {
    w[k] += *m;
  }
}
