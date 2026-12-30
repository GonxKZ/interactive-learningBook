struct activacion {
  int i;
  int v[5];
};

int suma(int *k, int (*x)(struct activacion *), int n, struct activacion *quien_llama) {
  int s = 0;
  for (*k = 1; *k <= n; ++*k) s += x(quien_llama);
  return s;
}

static int elemento(struct activacion *a) {
  return a->v[a->i];
}

int suma_del_vector(struct activacion *a) {
  return suma(&a->i, elemento, 4, a);
}
