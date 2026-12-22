// La misma función, llamada con una caja de cuatro.
struct particula {
  int x;
  int v;
};

void avanzar(struct particula (*caja)[5]);

int main(void) {
  struct particula cuatro[4] = {{0, 1}, {3, 1}, {5, 1}, {6, 1}};
  avanzar(&cuatro);
  return 0;
}
