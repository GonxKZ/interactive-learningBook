#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    void *sitio = malloc(4);
    if (sitio == nullptr)
        return 1;

    int *entero = sitio;
    *entero = 7;
    printf("como int:   %d\n", *entero);

    float *real = sitio;
    *real = 2.5f;
    printf("como float: %g\n", *real);

    unsigned bits = 0x40490fdb;
    memcpy(sitio, &bits, sizeof bits);
    printf("como unsigned: %08x\n", *(unsigned *)sitio);
    free(sitio);
}
