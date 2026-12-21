#include <stdint.h>
#include <stdio.h>
#include <string.h>

struct particula {
    char color;
    double x;
    double v;
};

// region: huella
static uint32_t mezclar(uint32_t huella, const void *donde, size_t cuantos) {
    const unsigned char *byte = donde;
    for (size_t i = 0; i < cuantos; i++) {
        huella = huella * 31u + byte[i];
    }
    return huella;
}

static uint32_t mezclar_real(uint32_t huella, double valor) {
    if (valor == 0.0) {
        valor = 0.0;
    }
    return mezclar(huella, &valor, sizeof valor);
}

static uint32_t huella_de(const struct particula *p) {
    uint32_t huella = mezclar(7u, &p->color, sizeof p->color);
    huella = mezclar_real(huella, p->x);
    return mezclar_real(huella, p->v);
}
// endregion

int main(void) {
    struct particula a, b;
    memset(&a, 0x00, sizeof a);
    memset(&b, 0xaa, sizeof b);
    a.color = b.color = 'r';
    a.x = b.x = 2.0;
    a.v = 0.0;
    b.v = -0.0;

    printf("por bytes:    %08x y %08x\n", mezclar(7u, &a, sizeof a), mezclar(7u, &b, sizeof b));
    printf("por miembros: %08x y %08x\n", huella_de(&a), huella_de(&b));
}
