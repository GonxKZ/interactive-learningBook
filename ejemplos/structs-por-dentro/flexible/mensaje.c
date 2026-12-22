#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct mensaje {
    size_t largo;
    char tipo;
    char texto[];
};

static struct mensaje *nuevo(char tipo, const char *texto) {
    size_t largo = strlen(texto);
    struct mensaje *m = malloc(sizeof *m + largo);
    if (m == nullptr) return nullptr;
    m->largo = largo;
    m->tipo = tipo;
    memcpy(m->texto, texto, largo);
    return m;
}

int main(void) {
    printf("sizeof dice %zu y el texto empieza en el byte %zu\n",
           sizeof(struct mensaje), offsetof(struct mensaje, texto));
    struct mensaje *m = nuevo('a', "hola, mundo");
    if (m == nullptr) return 1;
    printf("%c: %.*s\n", m->tipo, (int)m->largo, m->texto);

    struct mensaje copia = *m;
    printf("la copia mide %zu bytes\n", sizeof copia);
    free(m);
}
