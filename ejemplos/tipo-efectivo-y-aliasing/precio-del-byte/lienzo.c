#include "lienzo.h"

void pintar(struct lienzo *l, uint8_t color) {
    for (int i = 0; i < l->largo; i++)
        l->datos[i] = color;
}

void pintar_con_copia(struct lienzo *l, uint8_t color) {
    uint8_t *datos = l->datos;
    int largo = l->largo;
    for (int i = 0; i < largo; i++)
        datos[i] = color;
}
