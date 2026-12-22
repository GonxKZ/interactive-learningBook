#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// region: pila
struct cabecera {
    alignas(16) size_t avance_anterior;
};

constexpr size_t CABIDA = 4096;
static unsigned char *zona;
static size_t avance = 0;

static void *pedir(size_t n) {
    if (n > CABIDA) return nullptr;
    size_t total = sizeof(struct cabecera) + ((n + 15) & ~(size_t)15);
    if (total > CABIDA - avance) return nullptr;
    struct cabecera *c = (struct cabecera *)(zona + avance);
    c->avance_anterior = avance;
    avance += total;
    return c + 1;
}

static void liberar(void *p) {
    struct cabecera *c = (struct cabecera *)p - 1;
    avance = c->avance_anterior;
}
// endregion

static int byte_de(const void *p) { return (int)((const unsigned char *)p - zona); }

// region: uso
int main(void) {
    zona = malloc(CABIDA);
    if (zona == nullptr) return 1;
    char *a = pedir(100);
    char *b = pedir(100);
    char *c = pedir(100);
    printf("a en %d, b en %d, c en %d, avance %zu\n", byte_de(a), byte_de(b), byte_de(c), avance);
    strcpy(c, "sigo aquí");
    liberar(b);
    char *d = pedir(200);
    memset(d, '-', 200);
    printf("d en %d, y c dice «%.9s»\n", byte_de(d), c);
}
// endregion
