#include <stdio.h>
#include "particula.h"

int main(void)
{
    // region: lee
    FILE *f = fopen("nube.bin", "rb");
    struct particula p;
    while (fread(&p, sizeof p, 1, f) == 1)
        printf("id %-10u  x %-9g  y %-9g  edad %u\n", p.id, p.x, p.y, p.edad);
    fclose(f);
    // endregion
    printf("leídos de %zu en %zu bytes\n", sizeof p, sizeof p);
}
