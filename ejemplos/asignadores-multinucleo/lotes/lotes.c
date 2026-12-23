// Una lista por hilo que se llena y se vacía por lotes en la de todos.
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

constexpr int HILOS = 4;
constexpr int RAFAGA = 100;
constexpr int RAFAGAS = 10'000;
constexpr int MIDE = 64;
constexpr int CASILLAS = 16'384;   // de sobra: al acabar, cada hilo se queda con las de su lista

struct casilla { struct casilla *siguiente; };

static struct casilla *central;
static pthread_mutex_t cerrojo = PTHREAD_MUTEX_INITIALIZER;
static long cierres;   // cuántas veces se ha cerrado el cerrojo

// region: lotes
static int lote;
static thread_local struct casilla *cache;
static thread_local int tengo;

static void pasar(struct casilla **de, struct casilla **a, int cuantas) {
    pthread_mutex_lock(&cerrojo);
    cierres++;
    while (cuantas-- > 0) {
        struct casilla *c = *de;
        *de = c->siguiente;
        c->siguiente = *a;
        *a = c;
    }
    pthread_mutex_unlock(&cerrojo);
}

static void *pedir(void) {
    if (tengo == 0) {
        pasar(&central, &cache, lote);
        tengo = lote;
    }
    tengo--;
    struct casilla *c = cache;
    cache = c->siguiente;
    return c;
}

static void liberar(void *p) {
    struct casilla *c = p;
    c->siguiente = cache;
    cache = c;
    tengo++;
    if (tengo == 2 * lote) {
        pasar(&cache, &central, lote);
        tengo = lote;
    }
}
// endregion

static void *trabajar(void *) {
    char *vivos[RAFAGA];
    for (int r = 0; r < RAFAGAS; r++) {
        for (int i = 0; i < RAFAGA; i++) *(vivos[i] = pedir()) = 1;
        for (int i = 0; i < RAFAGA; i++) liberar(vivos[i]);
    }
    return nullptr;
}

int main(void) {
    char *zona = aligned_alloc(MIDE, CASILLAS * MIDE);
    if (zona == nullptr) return 1;
    for (int i = 0; i < CASILLAS; i++) {
        struct casilla *c = (struct casilla *)(zona + i * MIDE);
        c->siguiente = central;
        central = c;
    }
    puts(" lote   cierres por cada mil parejas");
    for (lote = 1; lote <= 64; lote *= 4) {
        pthread_t hilo[HILOS];
        cierres = 0;
        for (int i = 0; i < HILOS; i++) pthread_create(&hilo[i], nullptr, trabajar, nullptr);
        for (int i = 0; i < HILOS; i++) pthread_join(hilo[i], nullptr);
        printf("%5d %30.0f\n", lote, (double)cierres * 1000 / ((double)HILOS * RAFAGAS * RAFAGA));
    }
}
