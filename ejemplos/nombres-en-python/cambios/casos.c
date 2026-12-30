/* Lo que hace cada recorrido de C de `lam-tres-modelos-de-variable`. */
#include <stdio.h>

struct particula { int x, v; };

static void bytes(const char *nombre, const void *donde, size_t cuantos) {
    const unsigned char *byte = donde;
    printf("%s:", nombre);
    for (size_t i = 0; i < cuantos; i++) printf(" %02x", byte[i]);
    printf("\n");
}

static void dos_particulas(void) {
    struct particula p = {0, 3};
    struct particula q = p;
    q.x = 9;
    bytes("p", &p, sizeof p);
    bytes("q", &q, sizeof q);
}

static void un_numero(void) {
    int n = 5;
    int m = n;
    m = 6;
    bytes("n", &n, sizeof n);
    bytes("m", &m, sizeof m);
}

static void con_puntero(void) {
    // region puntero
    struct particula p = {0, 3};
    struct particula *q = &p;
    q->x = 9;
    printf("p.x = %d\n", p.x);
    // endregion
    printf("la partícula ocupa %zu bytes, y el puntero, %zu\n", sizeof p, sizeof q);
}

int main(void) {
    dos_particulas();
    un_numero();
    con_puntero();
}
