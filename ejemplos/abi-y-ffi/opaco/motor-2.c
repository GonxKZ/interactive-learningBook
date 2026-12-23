#include "motor.h"
#include <stdlib.h>

struct motor {
    int version;
    float viento;
    float gravedad;
};

struct motor *motor_crea(float gravedad) {
    struct motor *m = malloc(sizeof *m);
    if (m) *m = (struct motor){.version = 2, .gravedad = gravedad};
    return m;
}

float motor_caida(const struct motor *m, float segundos) {
    return (m->gravedad - m->viento) * segundos * segundos / 2;
}

void motor_destruye(struct motor *m) { free(m); }
