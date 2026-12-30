#include <math.h>
#include "particulas.h"

int pasos_dados = 0;
static const float rebote = 0.9f;

void avanza(struct particula *p, float dt) {
    if (!p->viva) return;
    p->vy -= GRAVEDAD * dt;
    p->x += p->vx * dt;
    p->y += p->vy * dt;
    if (p->y < 0) {  // ha llegado al suelo
        p->y = 0;
        p->vy = -p->vy * rebote;
    }
    p->edad++;
    pasos_dados++;
}

float rapidez(const struct particula *p) {
    return hypotf(p->vx, p->vy);
}
