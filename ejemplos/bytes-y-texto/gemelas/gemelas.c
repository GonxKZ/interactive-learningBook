#include <stdio.h>
#include <string.h>

struct medida {
    char unidad;
    int valor;
};

int main(void) {
    struct medida a, b;
    memset(&a, 0x00, sizeof a);
    memset(&b, 0xff, sizeof b);

    a.unidad = 'm';
    a.valor = 7;
    b.unidad = 'm';
    b.valor = 7;

    printf("¿los mismos miembros? %s\n", a.unidad == b.unidad && a.valor == b.valor ? "sí" : "no");
    printf("¿los mismos bytes? %s\n", memcmp(&a, &b, sizeof a) == 0 ? "sí" : "no");
}
