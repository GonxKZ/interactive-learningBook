#include <stdio.h>
#include "particula.h"

int main(void)
{
    struct particula nube[3] = {
        {.id = 7, .x = 1.5f, .y = -2.25f, .vx = 0.5f, .color = 0xFF8000, .edad = 300},
        {.id = 8, .x = 3.0f, .y = 0.75f, .vy = -1.0f, .color = 0x00FF80, .edad = 12},
        {.id = 9, .x = -4.0f, .y = 6.5f, .vx = 0.25f, .color = 0x8000FF, .edad = 45},
    };
    // region: escribe
    FILE *f = fopen("nube.bin", "wb");
    fwrite(nube, sizeof nube[0], 3, f);
    fclose(f);
    // endregion
    printf("escritos %zu bytes por partícula\n", sizeof nube[0]);
}
