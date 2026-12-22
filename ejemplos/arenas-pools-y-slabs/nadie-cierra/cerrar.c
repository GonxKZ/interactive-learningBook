#include <errno.h>
#include <stddef.h>
#include <stdio.h>
#include <string.h>

constexpr size_t CABIDA = 1024;
alignas(16) static unsigned char zona[CABIDA];
static size_t avance = 0;

static void *pedir(size_t n) {
    if (n > CABIDA - avance) return nullptr;
    n = (n + 15) & ~(size_t)15;
    void *p = zona + avance;
    avance += n;
    return p;
}

static void vaciar(void) { avance = 0; }

// region: uso
struct sonido {
    FILE *archivo;
    int volumen;
};

int main(void) {
    for (int fotograma = 1; fotograma <= 1000; fotograma++) {
        struct sonido *s = pedir(sizeof *s);
        if (s == nullptr) return 1;
        s->archivo = fopen("/dev/null", "r");
        if (s->archivo == nullptr) {
            printf("fotograma %d: %s\n", fotograma, strerror(errno));
            return 0;
        }
        vaciar();   // el sitio vuelve a estar libre, y el archivo sigue abierto
    }
    printf("mil fotogramas\n");
}
// endregion
