// La misma pareja de pedir y liberar con tres asignadores y de 1 a 16 hilos.
#include "medir.h"

constexpr int PAREJAS = 200;
constexpr int VIVOS = 32;
constexpr int MIDE = 64;

struct casilla { struct casilla *siguiente; };

// region: un-cerrojo
static struct casilla *libres;
static pthread_mutex_t cerrojo = PTHREAD_MUTEX_INITIALIZER;

static void *pedir(void) {
    pthread_mutex_lock(&cerrojo);
    struct casilla *c = libres;
    libres = c->siguiente;
    pthread_mutex_unlock(&cerrojo);
    return c;
}

static void liberar(void *p) {
    struct casilla *c = p;
    pthread_mutex_lock(&cerrojo);
    c->siguiente = libres;
    libres = c;
    pthread_mutex_unlock(&cerrojo);
}
// endregion

// region: una-lista-por-hilo
static thread_local struct casilla *mias;

static void *pedir_de_lo_mio(void) {
    if (mias == nullptr) return pedir();
    struct casilla *c = mias;
    mias = c->siguiente;
    return c;
}

static void liberar_en_lo_mio(void *p) {
    struct casilla *c = p;
    c->siguiente = mias;
    mias = c;
}
// endregion

// Tiene 32 bloques y, en cada paso, cambia uno cualquiera por otro nuevo.
#define TRABAJO(nombre, PEDIR, LIBERAR)                         \
    static void nombre(void) {                                  \
        static thread_local char *vivos[VIVOS];                 \
        static thread_local uint32_t azar = 1;                  \
        if (vivos[0] == nullptr)                                \
            for (int i = 0; i < VIVOS; i++) vivos[i] = PEDIR(); \
        for (int i = 0; i < PAREJAS; i++) {                     \
            azar = azar * 1664525 + 1013904223;                 \
            uint32_t cual = azar >> 27;                         \
            LIBERAR(vivos[cual]);                               \
            *(vivos[cual] = PEDIR()) = 1;                       \
        }                                                       \
    }

static void *pedir_a_malloc(void) { return malloc(MIDE); }

TRABAJO(con_un_cerrojo, pedir, liberar)
TRABAJO(con_lista_propia, pedir_de_lo_mio, liberar_en_lo_mio)
TRABAJO(con_malloc, pedir_a_malloc, free)

constexpr int HILOS = 4;

int main(void) {
    // Los hilos de cada medida no devuelven sus bloques al acabar, así que hay de sobra para todas.
    constexpr int CASILLAS = 4096;
    char *zona = aligned_alloc(MIDE, CASILLAS * MIDE);
    for (int i = 0; i < CASILLAS; i++) liberar(zona + i * MIDE);
    puts("millones de parejas por segundo, entre todos los hilos");
    puts("hilos   un cerrojo   una lista por hilo   malloc de glibc");
    for (int hilos = 1; hilos <= HILOS; hilos *= 2) {
        double parejas = (double)hilos * PAREJAS * 1000;
        printf("%5d %12.0f %20.0f %17.0f\n", hilos, parejas / medir(hilos, con_un_cerrojo),
               parejas / medir(hilos, con_lista_propia), parejas / medir(hilos, con_malloc));
    }
}
