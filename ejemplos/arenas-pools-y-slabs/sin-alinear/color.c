#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>

constexpr size_t CABIDA = 1024;
static unsigned char *zona;
static size_t avance = 0;

static void *pedir(size_t n) {
    if (n > CABIDA - avance) return nullptr;
    void *p = zona + avance;
    avance += n;
    return p;
}

// region: uso
struct color {
    alignas(16) float canal[4];
};

int main(void) {
    zona = malloc(CABIDA);
    if (zona == nullptr) return 1;
    char *letra = pedir(5);
    struct color *azul = pedir(sizeof *azul);
    *letra = 'a';
    for (int i = 0; i < 4; i++) azul->canal[i] = i < 2 ? 0 : 1;
    printf("%c %.1f\n", *letra, azul->canal[2]);
    free(zona);
}
// endregion
