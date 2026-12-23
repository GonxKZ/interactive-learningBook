#include <signal.h>
#include <stdio.h>
#include <string.h>

static void al_avisar(int senal) { // en un aparato, esto sería un manejador
    static char orden[] = "luz encendida";
    (void)senal;
    strtok(orden, " "); // parte su propia frase
}

int main(void) {
    char frase[] = "uno dos tres cuatro";
    signal(SIGUSR1, al_avisar);

    for (char *palabra = strtok(frase, " "); palabra != NULL; palabra = strtok(NULL, " ")) {
        printf("%s\n", palabra);
        if (strcmp(palabra, "dos") == 0) {
            raise(SIGUSR1); // el aviso llega justo aquí
        }
    }
}
