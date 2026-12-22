// Una lista de `int` hecha con `void *`. Lee un caso y escribe su memoria.
#include <malloc.h>
#include <stdio.h>
#include <stdlib.h>

static int numeros[1000], orden[1000];

int main(void) {
  // Sin memoria intermedia, nadie más pide sitio al montón.
  setvbuf(stdin, NULL, _IONBF, 0);
  setvbuf(stdout, NULL, _IONBF, 0);
  int n;
  if (scanf("%d", &n) != 1) return 1;
  for (int i = 0; i < n; i++) if (scanf("%d", &orden[i]) != 1) return 1;
  for (int i = 0; i < n; i++) if (scanf("%d", &numeros[i]) != 1) return 1;
  void **lista = malloc(n * sizeof *lista);
  for (int k = 0; k < n; k++) {
    int *suelto = malloc(sizeof *suelto);
    *suelto = numeros[orden[k]];
    lista[orden[k]] = suelto;
  }
  size_t pedidos = malloc_usable_size(lista) + 8;
  for (int i = 0; i < n; i++) pedidos += malloc_usable_size(lista[i]) + 8;
  printf("pedidos %zu\n", pedidos);
  for (int i = 0; i < n; i++) {
    unsigned char *b = lista[i];
    printf("%d suelto+%td %02x %02x %02x %02x\n", i, (char *)lista[i] - (char *)lista, b[0], b[1], b[2], b[3]);
  }
  printf("iguales ");
  for (int i = 0; i + 1 < n; i++) printf("%d", lista[i] == lista[i + 1]);
  printf("\n");
}
