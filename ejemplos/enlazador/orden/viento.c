#include "particulas.h"

void sopla(struct particula *p, float fuerza) {
    p->vx += fuerza;
}
