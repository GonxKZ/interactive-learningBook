#include <stdio.h>

int main(void) {
    unsigned permisos = 0b110;
    if (permisos & 0b010 == 0b010) {
        printf("se puede escribir\n");
    } else {
        printf("no se puede escribir\n");
    }
    printf("%u %d\n", permisos & 0b001, permisos && 0b001);
}
