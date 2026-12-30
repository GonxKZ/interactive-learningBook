#include <stdio.h>
#define UNIDAD " m/s"

int main(void) {
    int pasos = 1;
    // ¿Se cuenta también el primero? \
    pasos++;
    printf("%d\n", pasos);
    puts("9,8" UNIDAD "\x32");
}
