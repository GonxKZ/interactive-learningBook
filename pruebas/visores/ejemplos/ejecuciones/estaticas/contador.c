#include <stdio.h>

int llamadas;
const char *saludo = "vuelta";
static int vueltas = 3;

static int siguiente(void) {
    static int contador = 0;
    contador++;
    llamadas++;
    return contador;
}

int main(void) {
    for (int i = 0; i < vueltas; i++) printf("%s %d\n", saludo, siguiente());
    return 0;
}
