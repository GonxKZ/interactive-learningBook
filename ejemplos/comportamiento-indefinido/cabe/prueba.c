#include <limits.h>
#include <stdio.h>

int cabe(const char *libre, const char *fin, unsigned largo);

int main(void) {
    static char sitio[64];
    const unsigned largos[] = {0, 1, 63, 64, 65, INT_MAX, UINT_MAX};
    for (size_t i = 0; i < sizeof largos / sizeof *largos; i++) {
        printf("%10u: %d\n", largos[i], cabe(sitio, sitio + 64, largos[i]));
    }
}
