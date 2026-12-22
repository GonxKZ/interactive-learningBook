#define _POSIX_C_SOURCE 200809L
#include <signal.h>
#include <stdio.h>
#include <string.h>

static void al_avisar(int senal) { // en un aparato, esto sería un manejador
    static char orden[] = "luz encendida";
    (void)senal;
    char *resto;
    strtok_r(orden, " ", &resto); // apunta por dónde va en una variable suya
}

int main(void) {
    char frase[] = "uno dos tres cuatro";
    char *resto;
    signal(SIGUSR1, al_avisar);

    for (char *palabra = strtok_r(frase, " ", &resto); palabra != NULL; palabra = strtok_r(NULL, " ", &resto)) {
        printf("%s\n", palabra);
        if (strcmp(palabra, "dos") == 0) {
            raise(SIGUSR1); // el aviso llega justo aquí
        }
    }
}
