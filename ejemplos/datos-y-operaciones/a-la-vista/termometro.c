#include "termometro.h"

static struct termometro unico = {.grados = 21};

const struct termometro *termometro_leer(void) {
#ifdef CON_SENSOR
    unico.sensor = 7;
#endif
    return &unico;
}
