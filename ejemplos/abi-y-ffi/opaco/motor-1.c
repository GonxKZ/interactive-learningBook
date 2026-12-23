#include "motor.h"
#include <stdlib.h>

struct motor {
    float gravedad;
};

struct motor *motor_crea(float gravedad) {
    struct motor *m = malloc(sizeof *m);
    if (m) *m = (struct motor){.gravedad = gravedad};
    return m;
}

float motor_caida(const struct motor *m, float segundos) {
    return m->gravedad * segundos * segundos / 2;
}

void motor_destruye(struct motor *m) { free(m); }
