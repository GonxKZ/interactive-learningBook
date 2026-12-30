#include <stdio.h>
#include <stdint.h>

/* La memoria de B en la PDP-11, vista como la ve el lenguaje. Palabras de 16 bits, numeradas. */
static int16_t m[64];

int main(void) {
  // region: vector
  /* auto v[4];  Una celda para `v` y otras cuatro detrás. En `v` queda el número de la primera. */
  enum { v = 20 };
  m[v] = 21;
  for (int i = 0; i < 4; ++i) m[m[v] + i] = 10 * (i + 1);

  printf("v es la celda %d y guarda un %d\n", v, m[v]);
  printf("v[2] es la celda %d y guarda un %d\n", m[v] + 2, m[m[v] + 2]);

  m[v] = m[v] + 1;   /* v = v + 1;  En B se puede. `v` es una celda como las demás. */
  printf("después de v = v + 1, v[2] guarda un %d\n", m[m[v] + 2]);
  // endregion

  // region: palabra
  int16_t p = 0x4948;
  printf("\ncomo número: %d\n", p);
  printf("como letras: %c%c\n", p & 0xff, p >> 8);
  printf("como dirección: la celda %d\n", p);
  printf("sumada con v, que es una dirección: %d\n", p + m[v]);
  // endregion
}
