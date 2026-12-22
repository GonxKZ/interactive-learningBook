#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>

// region: arena
constexpr size_t CABIDA = 1024;
static unsigned char *zona;
static size_t avance = 0;

static void *pedir(size_t n) {
    if (n > CABIDA - avance) return nullptr;
    void *p = zona + avance;
    avance += n;
    return p;
}
// endregion

// region: uso
int main(void) {
    zona = malloc(CABIDA);
    if (zona == nullptr) return 1;
    char *letra = pedir(5);
    double *peso = pedir(sizeof *peso);
    *letra = 'a';
    *peso = 2.5;
    printf("peso está en el byte %td\n", (unsigned char *)peso - zona);
    printf("%c %.1f\n", *letra, *peso);
    free(zona);
}
// endregion
