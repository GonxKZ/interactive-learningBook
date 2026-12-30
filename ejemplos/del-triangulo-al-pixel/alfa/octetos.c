#include <stdint.h>
#include <stdio.h>

// region: por
// a·b/255 redondeado al más cercano, con a y b de 0 a 255.
static uint8_t por(uint8_t a, uint8_t b) {
    unsigned t = a * b + 128u;
    return (uint8_t)((t + (t >> 8)) >> 8);
}
// endregion

// region: sobre
struct pixel {
    uint8_t r, v, a, alfa;  // premultiplicado
};
static struct pixel sobre(struct pixel d, struct pixel f) {
    uint8_t q = 255 - d.alfa;
    return (struct pixel){
        .r = (uint8_t)(d.r + por(f.r, q)),
        .v = (uint8_t)(d.v + por(f.v, q)),
        .a = (uint8_t)(d.a + por(f.a, q)),
        .alfa = (uint8_t)(d.alfa + por(f.alfa, q)),
    };
}
// endregion

int main(void) {
    int mal = 0, mal_corto = 0, se_pasa = 0;
    for (unsigned a = 0; a < 256; a++)
        for (unsigned b = 0; b < 256; b++) {
            unsigned bien = (2 * a * b + 255) / 510;
            mal += por((uint8_t)a, (uint8_t)b) != bien;
            mal_corto += (a * b >> 8) != bien;
        }
    for (unsigned alfa = 0; alfa < 256; alfa++)
        for (unsigned f = 0; f < 256; f++) se_pasa += alfa + por((uint8_t)f, (uint8_t)(255 - alfa)) > 255;
    printf("de 65536 productos, %d mal\n", mal);
    printf("con a * b >> 8, %d mal\n", mal_corto);
    printf("sumas que no caben en 8 bits: %d\n", se_pasa);
    struct pixel blanco = {255, 255, 255, 255}, nada = {0, 0, 0, 0};
    struct pixel medio = {128, 0, 0, 128};
    struct pixel p = sobre(medio, blanco), q = sobre(nada, blanco);
    printf("medio rojo sobre blanco: (%d, %d, %d, %d)\n", p.r, p.v, p.a, p.alfa);
    printf("nada sobre blanco: (%d, %d, %d, %d)\n", q.r, q.v, q.a, q.alfa);
}
