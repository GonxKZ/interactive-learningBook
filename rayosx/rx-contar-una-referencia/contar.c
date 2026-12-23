#include <stdint.h>

struct objeto {
    uint32_t cuenta;
    uint16_t sobra, marcas;
    void *tipo;
};

#define INMORTAL (3u << 30)

void destruir(struct objeto *o);

struct objeto *otra(struct objeto *o) {
    uint32_t cuenta = o->cuenta;
    if (cuenta < INMORTAL)
        o->cuenta = cuenta + 1;
    return o;
}

void una_menos(struct objeto *o) {
    if ((int32_t)o->cuenta < 0)
        return;
    if (--o->cuenta == 0)
        destruir(o);
}
