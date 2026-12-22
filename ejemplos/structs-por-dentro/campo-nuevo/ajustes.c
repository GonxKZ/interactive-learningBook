#include <stddef.h>
#include <stdio.h>

struct antes { int version; double escala; char modo; };
struct ajustes {
    int version;
    short idioma;  // ocupa parte del hueco que había delante de escala
    double escala;
    char modo;
};

#define SIGUE(campo)                                                  \
    static_assert(offsetof(struct ajustes, campo) ==                  \
                  offsetof(struct antes, campo))
SIGUE(version);
SIGUE(escala);
SIGUE(modo);
static_assert(sizeof(struct ajustes) == sizeof(struct antes));

int main(void) {
    printf("sigue en %zu bytes, con idioma en %zu\n",
           sizeof(struct ajustes), offsetof(struct ajustes, idioma));
}
