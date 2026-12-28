#include <math.h>
#include "particulas.h"

__asm__(".symver en_metros, rapidez@FISICA_1");
__asm__(".symver en_km_por_hora, rapidez@@FISICA_2");

float en_metros(const struct particula *p) {
    return hypotf(p->vx, p->vy);
}

float en_km_por_hora(const struct particula *p) {
    return 3.6f * hypotf(p->vx, p->vy);
}
