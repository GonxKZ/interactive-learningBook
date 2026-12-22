#include <stdint.h>
#include <stdio.h>
#include <string.h>

struct punto {
    char color;
    double x;
    int64_t id;
};

// Ocho bytes, el de menos peso primero, sea cual sea la máquina.
static void poner(unsigned char *b, uint64_t n) {
    for (int i = 0; i < 8; i++) b[i] = (unsigned char)(n >> 8 * i);
}

static void empaquetar(unsigned char b[static 17],
                       const struct punto *p) {
    uint64_t x;
    static_assert(sizeof x == sizeof p->x);
    memcpy(&x, &p->x, sizeof x);
    b[0] = (unsigned char)p->color;
    poner(b + 1, x);
    poner(b + 9, (uint64_t)p->id);
}

int main(void) {
    struct punto p = {'r', 1.5, 258};
    unsigned char b[17];
    empaquetar(b, &p);
    fwrite(b, 1, sizeof b, stdout);
}
