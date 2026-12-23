// Los objetos de un reloj de ajedrez electrónico. Todo está reservado antes
// de empezar, y cada evento se atiende entero.
#include <stdint.h>
#include <stdio.h>

// region: objeto
typedef enum { PULSADO, SEGUNDO } senal;
typedef struct objeto objeto;
struct objeto {
    void (*estado)(objeto *, senal);  // en qué estado está
    uint8_t cola[8], primero, cuantos;
};
static void deja(objeto *o, senal s) {
    if (o->cuantos < 8) o->cola[(o->primero + o->cuantos++) % 8] = s;
}
static int atiende(objeto *o) {  // uno, y hasta el final
    if (o->cuantos == 0) return 0;
    const senal s = o->cola[o->primero];
    o->primero = (o->primero + 1) % 8;
    --o->cuantos;
    o->estado(o, s);
    return 1;
}
// endregion

// region: reloj
typedef struct {
    objeto base;
    uint16_t blancas, negras;
} reloj;
static void corren_negras(objeto *o, senal s);
static void corren_blancas(objeto *o, senal s) {
    reloj *r = (reloj *)o;
    if (s == SEGUNDO) --r->blancas;
    if (s == PULSADO) o->estado = corren_negras;
}
static void corren_negras(objeto *o, senal s) {
    reloj *r = (reloj *)o;
    if (s == SEGUNDO) --r->negras;
    if (s == PULSADO) o->estado = corren_blancas;
}
static reloj mesas[3] = {
    {{corren_blancas, {0}, 0, 0}, 300, 300},
    {{corren_blancas, {0}, 0, 0}, 300, 300},
    {{corren_blancas, {0}, 0, 0}, 300, 300},
};
// endregion

int main(void) {
    // La mesa 0 piensa 3 s, pulsa, y las negras piensan 2.
    const senal pasa[] = {SEGUNDO, SEGUNDO, SEGUNDO, PULSADO, SEGUNDO, SEGUNDO};
    for (unsigned i = 0; i < 6; ++i) deja(&mesas[0].base, pasa[i]);
    while (atiende(&mesas[0].base)) {}
    printf("blancas %d, negras %d\n", mesas[0].blancas, mesas[0].negras);
    printf("tres mesas ocupan %zu bytes\n", sizeof mesas);
}
