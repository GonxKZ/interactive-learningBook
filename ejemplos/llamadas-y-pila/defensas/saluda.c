#include <stdio.h>

/* Lee una línea y no pregunta cuánto cabe, como hacía gets. */
static void lee(char *destino) {
    int c;
    while ((c = getchar()) != EOF && c != '\n') *destino++ = (char)c;
    *destino = '\0';
}

static void enseña(const char *cuando, const long *marco) {
    printf("%s\n", cuando);
    printf("  dirección de vuelta  %016lx\n", marco[1]);
    printf("  rbp guardado         %016lx\n", marco[0]);
    printf("  canario              %016lx\n", marco[-1]);
    printf("  relleno              %016lx\n", marco[-2]);
    printf("  nombre[8] a [15]     %016lx\n", marco[-3]);
    printf("  nombre[0] a [7]      %016lx\n", marco[-4]);
    fflush(stdout);
}

void saluda(void) {
    char nombre[16] = {0};
    enseña("antes de leer", __builtin_frame_address(0));
    lee(nombre);
    enseña("después de leer", __builtin_frame_address(0));
}

int main(void) {
    saluda();
    puts("he vuelto");
}
