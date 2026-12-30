#include <math.h>
#include <stdio.h>
#include <stdlib.h>

enum tramo { parque, puente, meta };
const char *nombres[] = {"parque", "puente", "meta"};

struct punto { float x, y; };

double separacion(struct punto a, struct punto b) {
    float x = a.x - b.x;
    float y = a.y - b.y;
    return sqrt(x * x + y * y);
}

int main(void) {
    struct punto real[] = {{120, 0}, {400, 230}, {910, 360}};
    struct punto virtual[] = {
        {.y = 2, .x = 127},
        {.y = 252, .x = 435},
        {.y = 400, .x = 1000},
    };
    double *metros = malloc(3 * sizeof *metros);
    if (metros == NULL) return 1;
    for (enum tramo t = parque; t <= meta; t++)
        metros[t] = separacion(real[t], virtual[t]);
    for (enum tramo t = parque; t <= meta; t++)
        printf("%s: %f m\n", nombres[t], metros[t]);
    free(metros);
}
