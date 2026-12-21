struct particula {
  int x;
  int v;
};

struct caja {
  struct particula particulas[32];
};

void vaciar(struct caja *c) {
  *c = (struct caja){0};
}
