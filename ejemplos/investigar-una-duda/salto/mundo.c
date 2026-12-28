#include "particulas.h"

struct particula mundo[4] = {
    {.id = 0, .x = 0, .vx = 1, .viva = true, .edad = 0},
    {.id = 1, .x = 10, .vx = 1, .viva = true, .edad = 1},
    {.id = 2, .x = 20, .vx = 1, .viva = true, .edad = 5},
    {.id = 3, .x = 90, .vx = 1, .viva = true, .edad = 2},
};
int cuantas = 4;

void avanza(struct particula *p, float dt) {
    p->x += p->vx * dt;
    p->y += p->vy * dt;
    p->edad++;
}

// La última pasa a ocupar el hueco.
void quita(int cual) {
    mundo[cual] = mundo[--cuantas];
}
