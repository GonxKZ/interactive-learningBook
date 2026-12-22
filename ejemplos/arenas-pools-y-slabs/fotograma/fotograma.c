#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>

constexpr int CELDAS = 1024;
constexpr size_t ZONA = 64u << 20;

struct nodo {
    struct nodo *siguiente;
    int particula;
};

static struct nodo *celda[CELDAS];
static int cuantas;

static void apuntar(struct nodo *n, int particula) {
    int c = particula * 37 % CELDAS;
    n->particula = particula;
    n->siguiente = celda[c];
    celda[c] = n;
}

// region: con-malloc
static void llenar_con_malloc(void) {
    for (int i = 0; i < cuantas; i++) {
        struct nodo *n = malloc(sizeof *n);
        if (n == nullptr) exit(1);
        apuntar(n, i);
    }
}

static void vaciar_con_free(void) {
    for (int c = 0; c < CELDAS; c++) {
        while (celda[c] != nullptr) {
            struct nodo *n = celda[c];
            celda[c] = n->siguiente;
            free(n);
        }
    }
}
// endregion

static unsigned char *zona;

// region: con-arena
static size_t avance;

static void *pedir(size_t n) {
    n = (n + 15) & ~(size_t)15;
    if (n > ZONA - avance) return nullptr;
    void *p = zona + avance;
    avance += n;
    return p;
}

static void llenar_con_arena(void) {
    for (int i = 0; i < cuantas; i++) {
        struct nodo *n = pedir(sizeof *n);
        if (n == nullptr) exit(1);
        apuntar(n, i);
    }
}

static void vaciar_arena(void) {
    memset(celda, 0, sizeof celda);
    avance = 0;
}
// endregion

// region: con-pool
union hueco {
    union hueco *siguiente;
    struct nodo nodo;
};

static union hueco *libre;

static void llenar_con_pool(void) {
    for (int i = 0; i < cuantas; i++) {
        union hueco *h = libre;
        if (h == nullptr) exit(1);
        libre = h->siguiente;
        apuntar(&h->nodo, i);
    }
}

static void vaciar_con_pool(void) {
    for (int c = 0; c < CELDAS; c++) {
        while (celda[c] != nullptr) {
            union hueco *h = (union hueco *)celda[c];
            celda[c] = h->nodo.siguiente;
            h->siguiente = libre;
            libre = h;
        }
    }
}
// endregion

static void preparar_pool(void) {
    union hueco *casillas = (union hueco *)zona;
    for (int i = cuantas - 1; i >= 0; i--) {
        casillas[i].siguiente = libre;
        libre = &casillas[i];
    }
}

static unsigned char *pedir_zona(void) {
    unsigned char *p = mmap(nullptr, ZONA, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (p == MAP_FAILED) exit(1);
    return p;
}

// region: con-arena-que-entrega
static void llenar_arena_nueva(void) {
    zona = pedir_zona();
    llenar_con_arena();
}

static void entregar_arena(void) {
    vaciar_arena();
    munmap(zona, ZONA);
}
// endregion

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

static void medir(const char *nombre, void (*llenar)(void), void (*vaciar)(void)) {
    double mejor_llenar = 1e18, mejor_vaciar = 1e18;
    for (int fotograma = 0; fotograma < 20'000'000 / cuantas; fotograma++) {
        double a = ahora();
        llenar();
        double b = ahora();
        vaciar();
        double c = ahora();
        if (b - a < mejor_llenar) mejor_llenar = b - a;
        if (c - b < mejor_vaciar) mejor_vaciar = c - b;
    }
    printf("%-26s %6.2f %8.2f %12.1f\n", nombre, mejor_llenar / cuantas, mejor_vaciar / cuantas,
           (mejor_llenar + mejor_vaciar) / 1000);
}

int main(int argc, char **argv) {
    cuantas = argc > 1 ? atoi(argv[1]) : 10'000;
    zona = pedir_zona();
    printf("%d partículas            llenar   vaciar   fotograma\n", cuantas);
    printf("                           ns/nodo  ns/nodo           us\n");
    medir("malloc y free", llenar_con_malloc, vaciar_con_free);
    medir("arena", llenar_con_arena, vaciar_arena);
    preparar_pool();
    medir("pool", llenar_con_pool, vaciar_con_pool);
    medir("arena nueva cada vez", llenar_arena_nueva, entregar_arena);
}
