#include <math.h>
#include "particulas.h"

float rapidez(const struct particula *p) {
    return hypotf(p->vx, p->vy);
}
