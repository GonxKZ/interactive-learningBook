#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct ficha {
    char apodo[24];
    unsigned guardian;
    int administrador;
};

static unsigned secreto;

static bool intacta(const struct ficha *ficha) {
    return ficha->guardian == secreto;
}

static void entra(const char *apodo) {
    struct ficha ficha = {.guardian = secreto};
    // La copia sigue estando mal: no mira si cabe.
    char *destino = (char *)&ficha;
    for (size_t i = 0; i <= strlen(apodo); i += 1)
        destino[i] = apodo[i];

    if (!intacta(&ficha)) {
        puts("la ficha está estropeada, no me fío de ella");
        return;
    }
    printf("%s, administrador: %d\n", ficha.apodo,
           ficha.administrador);
}

int main(void) {
    secreto = arc4random();
    entra("Reina");
    entra("Reinas de los Siete Mares");
}
