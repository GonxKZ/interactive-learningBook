#include <stdint.h>
#include <stdio.h>

struct particula {
    uint32_t id;
    float x, y;
    float vx, vy;
};

// Lo mismo y, además, lo que hace falta para pintarla.
struct con_pintura {
    uint32_t id;
    float x, y;
    float vx, vy;
    float color[4];
    float edad, brillo, giro;
    char textura[16];
};

enum { CUANTAS = 1'000'000, LINEA = 64 };

#define CUENTA(que)                                            \
    printf("%-11s %2zu bytes, y un millón son %7zu líneas\n",  \
           #que, sizeof(struct que),                           \
           (CUANTAS * sizeof(struct que) + LINEA - 1) / LINEA)

int main(void) {
    CUENTA(particula);
    CUENTA(con_pintura);
}
