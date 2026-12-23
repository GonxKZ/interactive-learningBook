#include <stdio.h>

// region: parametro
static size_t mide(int a[10]) { return sizeof a; }
// endregion

int main(void) {
  int a[10];
  printf("fuera %zu, dentro %zu\n", sizeof a, mide(a));

  // region: mascara
  int banderas = 6, mascara = 4;
  printf("%d %d\n", banderas & mascara == 4, (banderas & mascara) == 4);
  // endregion
}
