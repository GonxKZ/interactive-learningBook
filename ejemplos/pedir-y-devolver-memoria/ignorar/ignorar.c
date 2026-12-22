// Una función que entrega un trozo de memoria, y alguien que no lo recoge.
#include <stdlib.h>

struct particula {
  int x;
  int v;
};

// region: interfaz
// Devuelve una partícula nueva, o nulo si no hay memoria.
// Es de quien llama, que la libera con free.
[[nodiscard("nadie la va a liberar")]]
struct particula *nacer(int x, int v);
// endregion

int main(void) {
  nacer(3, 1);
  return 0;
}
