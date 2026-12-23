#include <stdio.h>
#include "particulas.h"

extern const char __executable_start[], end[];

int main(void) {
    struct particula p = {.viva = true};
    avanza(&p, 0.25f);
    const char *d = (const char *)&pasos_dados;
    printf("pasos dados: %d\n", pasos_dados);
    printf("la variable está en %s\n",
           __executable_start <= d && d < end ? "el ejecutable" : "la biblioteca");
}
