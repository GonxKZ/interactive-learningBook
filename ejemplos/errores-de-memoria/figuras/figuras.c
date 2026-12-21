#include <stdio.h>
#include <string.h>

struct circulo {
    int clase;                  // 1
    double radio;
};

struct rotulo {
    int clase;                  // 2
    const char *texto;
};

void dibujar_circulo(const void *figura) {
    const struct circulo *c = figura;
    printf("círculo de radio %g\n", c->radio);
}

void dibujar_rotulo(const void *figura) {
    const struct rotulo *r = figura;
    printf("rótulo de %zu letras\n", strlen(r->texto));
}

int main(void) {
    struct circulo sol = {.clase = 1, .radio = 2.5};
    struct rotulo titulo = {.clase = 2, .texto = "verano"};
    dibujar_circulo(&sol);
    dibujar_rotulo(&titulo);
    dibujar_circulo(&titulo);
    fflush(stdout);
    dibujar_rotulo(&sol);
}
