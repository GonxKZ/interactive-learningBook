#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

// Sin este atributo, ASan vigilaría también la lectura de su propia sombra.
__attribute__((no_sanitize("address")))
void enseñar(const char *cuando, const char *p) {
    uintptr_t direccion = (uintptr_t)p;
    const unsigned char *sombra = (const unsigned char *)((direccion >> 3) + 0x7fff8000);
    printf("%s:", cuando);
    for (int i = -2; i < 4; i++)
        printf(" %02x", sombra[i]);
    printf("\n");
}

int main() {
    char *p = malloc(13);
    enseñar("vivo", p);
    free(p);
    enseñar("liberado", p);
}
