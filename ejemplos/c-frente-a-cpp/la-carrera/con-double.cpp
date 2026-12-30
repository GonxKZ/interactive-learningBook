#include <math.h>
#include <stdio.h>
#include <stdlib.h>

enum tramo { parque, puente, meta };
const char *nombres[] = {"parque", "puente", "meta"};

struct punto { float x, y; };

double separacion(struct punto a, struct punto b) {
    double x = a.x - b.x;
    double y = a.y - b.y;
    return sqrt(x * x + y * y);
}

int main(void) {
    struct punto real[] = {{120, 0}, {400, 230}, {910, 360}};
    struct punto ideal[] = {
        {.x = 127, .y = 2},
        {.x = 435, .y = 252},
        {.x = 1000, .y = 400},
    };
    double *metros = (double *)malloc(3 * sizeof *metros);
    if (metros == NULL) return 1;
    for (int t = parque; t <= meta; t++)
        metros[t] = separacion(real[t], ideal[t]);
    for (int t = parque; t <= meta; t++)
        printf("%s: %f m\n", nombres[t], metros[t]);
    free(metros);
}
