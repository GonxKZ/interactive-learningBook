// La pregunta llega después de haber leído.
struct particula {
  int x;
  int v;
};

int velocidad(struct particula *p) {
  int v = p->v;
  if (p == nullptr) {
    return 0;
  }
  return v;
}
