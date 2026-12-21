#include <stddef.h>
#include <stdio.h>

alignas(64) static unsigned char zona[1024];
static size_t avance = 0;

static void *pedir(size_t n) {
    if (n > sizeof zona - avance) return nullptr;
    void *p = zona + avance;
    avance += n;
    return p;
}

// region: uso
struct color {
    alignas(16) float canal[4];
};

int main(void) {
    char *letras = pedir(5);
    struct color *c = pedir(sizeof *c);
    letras[0] = 'a';
    *c = (struct color){{0, 0, 1, 1}};
    printf("%c %.1f\n", letras[0], c->canal[2]);
}
// endregion
