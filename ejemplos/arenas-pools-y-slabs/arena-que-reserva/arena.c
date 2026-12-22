#include <stddef.h>
#include <stdio.h>
#include <sys/mman.h>

// region: arena
constexpr size_t PAGINA = 4096;
constexpr size_t TRAMO = 16 * PAGINA;
constexpr size_t RESERVA = 64ul << 30;

struct arena {
    unsigned char *base;
    size_t avance;
    size_t comprometido;
};

static bool reservar(struct arena *a) {
    void *p = mmap(nullptr, RESERVA, PROT_NONE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) return false;
    *a = (struct arena){.base = p};
    return true;
}

static void *pedir(struct arena *a, size_t n) {
    if (n > RESERVA - 15) return nullptr;
    n = (n + 15) & ~(size_t)15;
    if (n > RESERVA - a->avance) return nullptr;
    size_t final = a->avance + n;
    if (final > a->comprometido) {
        size_t hasta = (final + TRAMO - 1) & ~(TRAMO - 1);
        unsigned char *desde = a->base + a->comprometido;
        if (mprotect(desde, hasta - a->comprometido, PROT_READ | PROT_WRITE) != 0) return nullptr;
        a->comprometido = hasta;
    }
    void *p = a->base + a->avance;
    a->avance = final;
    return p;
}
// endregion

static size_t residente(const struct arena *a) {
    static unsigned char tiene_marco[16384];
    size_t paginas = 0;
    if (a->comprometido == 0 || mincore(a->base, a->comprometido, tiene_marco) != 0) return 0;
    for (size_t i = 0; i < a->comprometido / PAGINA; i++) paginas += tiene_marco[i] & 1;
    return paginas * PAGINA;
}

static void mirar(const char *cuando, const struct arena *a) {
    printf("%-28s %10zu %10zu KiB %8zu KiB\n", cuando, a->avance, a->comprometido / 1024,
           residente(a) / 1024);
}

int main(void) {
    struct arena a;
    if (!reservar(&a)) return 1;
    printf("%-28s %10s %14s %12s\n", "", "avance", "comprometido", "residente");
    mirar("recién reservada", &a);
    for (int i = 0; i < 100; i++) {
        int *p = pedir(&a, 1000);
        if (p == nullptr) return 1;
        *p = i;
    }
    mirar("cien objetos de 1000 bytes", &a);
    unsigned char *grande = pedir(&a, 50 << 20);
    if (grande == nullptr) return 1;
    mirar("50 MiB pedidos, sin tocar", &a);
    for (size_t i = 0; i < 50 << 20; i += PAGINA) grande[i] = 1;
    mirar("los 50 MiB, tocados", &a);
    a.avance = 0;
    mirar("vaciada", &a);
    madvise(a.base, a.comprometido, MADV_DONTNEED);
    mirar("con las páginas entregadas", &a);
}
