#include <stdio.h>

int main(void) {
  // region: con-for
  for (int i = 0; i < 5; i++) {
    if (i == 2) continue;
    printf("%d ", i);
  }
  // endregion
  printf("\n");
  // region: con-while
  int i = 0;
  while (i < 5) {
    if (i == 2) continue;
    printf("%d ", i);
    i++;
  }
  // endregion
  return 0;
}
