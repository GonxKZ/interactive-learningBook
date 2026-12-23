#include "casos.h"

bool crece(int x) { return x + 1 > x; }

bool da_la_vuelta(const char *p, unsigned n) { return p + n < p; }

int apaga(struct lampara *l) {
    int vatios = l->vatios;
    if (l == nullptr) return -1;
    l->encendida = false;
    return vatios;
}

int relee(int *entero, float *decimal) {
    *entero = 1;
    *decimal = 2;
    return *entero;
}
