#include <stdio.h>

struct punto { int id; float x, y; };

static const struct punto salida[] = {
#include "puntos.txt"
};

int main(void) {
    for (int i = 0; i < 2; i++)
        printf("%d: x=%.1f y=%.1f\n", salida[i].id, salida[i].x, salida[i].y);
}
