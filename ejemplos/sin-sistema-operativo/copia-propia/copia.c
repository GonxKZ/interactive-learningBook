struct particula {
  int x;
  int v;
};

struct caja {
  struct particula particulas[32];
};

void guardar(struct caja *copia, const struct caja *original) {
  *copia = *original;
}
