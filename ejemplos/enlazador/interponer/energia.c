#include <math.h>
#include "particulas.h"

float rapidez(const struct particula *p) {
    return hypotf(p->vx, p->vy);
}

float energia(const struct particula *p) {
    float v = rapidez(p);
    return 0.5f * v * v;
}
