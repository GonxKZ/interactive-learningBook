#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static void leer(int descriptor) {
    char sitio[16] = {0};
    if (read(descriptor, sitio, 15) == -1) printf("leer del %d: %s\n", descriptor, strerror(errno));
    else printf("leer del %d: %s", descriptor, sitio);
}

// region: main
int main(void) {
    int cartas = open("cartas.txt", O_RDONLY);
    leer(cartas);
    close(cartas);
    leer(cartas);
    int facturas = open("facturas.txt", O_RDONLY);
    leer(cartas);
    close(facturas);
}
// endregion
