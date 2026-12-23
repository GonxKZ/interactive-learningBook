#include <stdio.h>
#include <string.h>

typedef int accion(int);

int doble(int n) { return 2 * n; }
int cierra(int n) { return printf("cierro la puerta %d\n", n); }
void abre_todas(void) { puts("abro todas las puertas"); }

struct boton { char rotulo[8]; accion *al_pulsar; };

int main(int palabras, char **palabra) {
    struct boton boton = {"doble", doble};

    // Esto hace de escritura fuera de sitio.
    void *otra = (void *)doble;
    if (palabras > 1 && strcmp(palabra[1], "cierra") == 0)
        otra = (void *)cierra;
    if (palabras > 1 && strcmp(palabra[1], "abre") == 0)
        otra = (void *)abre_todas;
    memcpy(&boton.al_pulsar, &otra, sizeof otra);

    int resultado = boton.al_pulsar(21);
    if (palabras == 1) printf("%s: %d\n", boton.rotulo, resultado);
}
