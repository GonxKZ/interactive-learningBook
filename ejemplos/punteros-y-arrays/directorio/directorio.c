// Un directorio de los primeros Unix, con entradas de 16 bytes.
#include <stdio.h>
#include <string.h>

struct entrada {
  unsigned short numero;
  char nombre[14];
};

// region: main
int main(void) {
  // 32 bytes tal como podrían venir del disco.
  unsigned char disco[32] = {
      41, 0, 'c', 'a', 'j', 'a', '.', 'c', 0, 0, 0, 0, 0, 0, 0, 0,
      57, 0, 'n', 'o', 't', 'a', 's', 0,   0, 0, 0, 0, 0, 0, 0, 0,
  };
  struct entrada directorio[2];
  memcpy(directorio, disco, sizeof directorio);
  printf("cada entrada: %zu bytes\n", sizeof directorio[0]);
  printf("cada nombre:  %zu bytes\n", sizeof directorio[0].nombre);
  for (int i = 0; i < 2; i++) {
    printf("%u %s\n", directorio[i].numero, directorio[i].nombre);
  }
  return 0;
}
// endregion
