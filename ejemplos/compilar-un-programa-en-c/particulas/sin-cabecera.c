#include <stdio.h>

struct particula {
    int id;
    float x, y, vx, vy;
    bool viva;
    int edad;
};
void avanza(struct particula *p, double dt);

int main(void) {
    struct particula p = {.id = 7, .y = 1, .vx = 1, .viva = true};
    avanza(&p, 0.25);
    printf("x=%.4f y=%.4f\n", p.x, p.y);
}
