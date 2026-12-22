#include "donde.h"

int contador = 42;
char hueco[12];

int main(void) {
    donde("contador", &contador);
    donde("hueco", hueco);
    printf("contador vale %d y está en %lx\n", contador,
           (unsigned long)&contador);
    printf("hueco está en %lx y vale", (unsigned long)hueco);
    for (int i = 0; i < 12; i++) printf(" %d", hueco[i]);
    printf("\n");
}
