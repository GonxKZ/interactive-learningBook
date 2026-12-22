// Tres filas de cuatro enteros: qué mide cada parte y dónde empieza.
#include <stdio.h>

int main(void) {
  int m[3][4] = {{0, 1, 2, 3}, {10, 11, 12, 13}, {20, 21, 22, 23}};
  char *principio = (char *)m;
  printf("sizeof: m %zu, m[0] %zu, m[0][0] %zu\n",
         sizeof m, sizeof m[0], sizeof m[0][0]);
  printf("m + 1     en el byte %td\n", (char *)(m + 1) - principio);
  printf("m[1]      en el byte %td\n", (char *)m[1] - principio);
  printf("m[1] + 1  en el byte %td\n", (char *)(m[1] + 1) - principio);
  printf("&m[2][3]  en el byte %td\n", (char *)&m[2][3] - principio);
  return 0;
}
