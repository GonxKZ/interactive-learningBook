#include <stdio.h>
#include <stdlib.h>

#define SIN_VIGILAR [[gnu::no_instrument_function]]

static void *sombra[1000]; // la segunda pila
static int altura = 0;

// GCC llama a esta al entrar en cada función del programa.
SIN_VIGILAR void __cyg_profile_func_enter(void *, void *vuelta) {
    sombra[altura++] = vuelta;
}

// Y a esta antes de salir.
SIN_VIGILAR void __cyg_profile_func_exit(void *, void *vuelta) {
    if (sombra[--altura] == vuelta) return;
    fputs("la dirección de vuelta ha cambiado\n", stderr);
    abort();
}

[[gnu::noinline]]
long apunta(int puesto) {
    volatile long casillas[4] = {};
    casillas[puesto] = 1; // nadie comprueba el puesto
    return casillas[0];
}

int main(void) {
    apunta(3);
    puts("con el 3, apunta ha vuelto");
    fflush(stdout);
    apunta(7);
    puts("con el 7, también");
}
