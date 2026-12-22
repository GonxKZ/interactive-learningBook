#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <threads.h>

struct conexion {
    mtx_t cerrojo;
    int referencias;
    char nombre[132];
};

static int construidas = 0, destruidas = 0;

// region: construir
static void construir(struct conexion *c) {
    mtx_init(&c->cerrojo, mtx_plain);
    c->referencias = 0;
    construidas++;
}

static void destruir(struct conexion *c) {
    mtx_destroy(&c->cerrojo);
    destruidas++;
}
// endregion

// region: slab
constexpr size_t PAGINA = 4096;

struct casilla {
    struct conexion objeto;
    struct casilla *siguiente;
};

struct slab {
    struct slab *siguiente;
    struct casilla *libre;
    int en_uso;
};

constexpr int CABEN = (PAGINA - sizeof(struct slab)) / sizeof(struct casilla);

static struct slab *slab_de(const void *objeto) {
    uintptr_t pagina = (uintptr_t)objeto & ~(uintptr_t)(PAGINA - 1);
    return (struct slab *)(pagina + PAGINA - sizeof(struct slab));
}
// endregion

static struct slab *con_huecos = nullptr;

// region: crecer
static bool crecer(void) {
    struct casilla *casillas = aligned_alloc(PAGINA, PAGINA);
    if (casillas == nullptr) return false;
    struct slab *s = slab_de(casillas);
    *s = (struct slab){.siguiente = con_huecos};
    for (int i = 0; i < CABEN; i++) {
        construir(&casillas[i].objeto);
        casillas[i].siguiente = s->libre;
        s->libre = &casillas[i];
    }
    con_huecos = s;
    return true;
}
// endregion

// region: pedir-y-liberar
static struct conexion *pedir(void) {
    if (con_huecos == nullptr && !crecer()) return nullptr;
    struct slab *s = con_huecos;
    struct casilla *c = s->libre;
    s->libre = c->siguiente;
    s->en_uso++;
    if (s->libre == nullptr) con_huecos = s->siguiente;
    return &c->objeto;
}

static void liberar(struct conexion *objeto) {
    struct casilla *c = (struct casilla *)objeto;
    struct slab *s = slab_de(c);
    if (s->libre == nullptr) {
        s->siguiente = con_huecos;
        con_huecos = s;
    }
    c->siguiente = s->libre;
    s->libre = c;
    s->en_uso--;
}
// endregion

// region: recuperar
static int recuperar(void) {
    int paginas = 0;
    struct slab **enlace = &con_huecos;
    while (*enlace != nullptr) {
        struct slab *s = *enlace;
        if (s->en_uso > 0) {
            enlace = &s->siguiente;
            continue;
        }
        *enlace = s->siguiente;
        for (struct casilla *c = s->libre; c != nullptr; c = c->siguiente) destruir(&c->objeto);
        free((void *)((uintptr_t)s & ~(uintptr_t)(PAGINA - 1)));
        paginas++;
    }
    return paginas;
}
// endregion

int main(void) {
    struct conexion *vivas[60];
    printf("caben %d conexiones de %zu bytes en cada slab\n", CABEN, sizeof(struct conexion));
    for (int i = 0; i < 60; i++) {
        vivas[i] = pedir();
        if (vivas[i] == nullptr) return 1;
    }
    for (int i = 0; i < 100'000; i++) {
        int cual = i * 7 % 60;
        liberar(vivas[cual]);
        vivas[cual] = pedir();
        if (vivas[cual] == nullptr) return 1;
    }
    printf("%d peticiones, %d construcciones\n", 100'060, construidas);
    for (int i = 0; i < 60; i++) if (i != 30) liberar(vivas[i]);
    int paginas = recuperar();
    printf("queda una viva: se recuperan %d páginas tras %d destrucciones\n", paginas, destruidas);
    vivas[30]->referencias = 3;
    liberar(vivas[30]);
    struct conexion *nueva = pedir();
    if (nueva == nullptr) return 1;
    printf("la siguiente conexión nace con %d referencias\n", nueva->referencias);
}
