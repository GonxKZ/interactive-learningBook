#include <stdio.h>

int main(void) {
    unsigned permisos = 0b110;
    if (permisos & 0b010 == 0b010) {
        printf("puedes escribir\n");
    } else {
        printf("denegado\n");
    }
    printf("%u y %d\n", permisos & 0b001, permisos && 0b001);
}
