#include <math.h>
#include "particulas.h"

[[gnu::visibility("hidden")]] float mide(const struct particula *p) {
    return hypotf(p->vx, p->vy);
}

float rapidez(const struct particula *p) {
    return mide(p);
}

float energia(const struct particula *p) {
    float v = mide(p);
    return 0.5f * v * v;
}
