#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

// region: arena
struct bloque {
    struct bloque *siguiente;
    unsigned char *disponible;
    unsigned char *limite;
    alignas(16) unsigned char datos[];
};

struct arena {
    struct bloque *primero;
    struct bloque *actual;
};

constexpr size_t NOMINAL = 10 * 1024;

static struct bloque *bloque_nuevo(size_t n) {
    size_t cabida = n > NOMINAL ? n : NOMINAL;
    struct bloque *b = malloc(sizeof *b + cabida);
    if (b == nullptr) return nullptr;
    b->siguiente = nullptr;
    b->disponible = b->datos;
    b->limite = b->datos + cabida;
    return b;
}

static void *pedir(struct arena *a, size_t n) {
    if (n > SIZE_MAX / 2) return nullptr;
    n = (n + 15) & ~(size_t)15;
    while (n > (size_t)(a->actual->limite - a->actual->disponible)) {
        struct bloque *b = a->actual->siguiente;
        if (b == nullptr) {
            b = bloque_nuevo(n);
            if (b == nullptr) return nullptr;
            a->actual->siguiente = b;
        }
        b->disponible = b->datos;
        a->actual = b;
    }
    void *p = a->actual->disponible;
    a->actual->disponible += n;
    return p;
}

static void vaciar(struct arena *a) {
    a->actual = a->primero;
    a->actual->disponible = a->actual->datos;
}
// endregion

static void contar(const char *cuando, const struct arena *a) {
    int en_uso = 1, todos = 0;
    size_t perdidos = 0;
    for (const struct bloque *b = a->primero; b != a->actual; b = b->siguiente) {
        en_uso++;
        perdidos += (size_t)(b->limite - b->disponible);
    }
    for (const struct bloque *b = a->primero; b != nullptr; b = b->siguiente) todos++;
    printf("%-28s %2d bloques en uso de %2d, %4zu bytes perdidos en los saltos\n",
           cuando, en_uso, todos, perdidos);
}

int main(void) {
    struct arena a = {.primero = bloque_nuevo(0)};
    if (a.primero == nullptr) return 1;
    a.actual = a.primero;

    for (int i = 0; i < 1000; i++) if (pedir(&a, 90) == nullptr) return 1;
    contar("mil peticiones de 90 bytes", &a);
    vaciar(&a);
    contar("tras vaciarla", &a);
    for (int i = 0; i < 300; i++) if (pedir(&a, 90) == nullptr) return 1;
    contar("trescientas de 90 bytes", &a);
    if (pedir(&a, 50'000) == nullptr) return 1;
    contar("y una de 50 000 bytes", &a);

    for (struct bloque *b = a.primero; b != nullptr;) {
        struct bloque *siguiente = b->siguiente;
        free(b);
        b = siguiente;
    }
}
