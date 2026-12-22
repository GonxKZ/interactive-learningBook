#include <stdint.h>

struct lienzo {
    uint8_t *datos;
    int largo;
};

void pintar(struct lienzo *l, uint8_t color);
void pintar_con_copia(struct lienzo *l, uint8_t color);
