#include <pthread.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

constexpr int BLOQUES = 1000;
constexpr int MIDE = 64;
constexpr int RONDAS = 1000;
constexpr size_t TROZO = 65536;

static long envios;   // cuántas veces se escribe en el buzón
static size_t trozos;

struct bloque { struct bloque *siguiente; };

struct monton {
    struct bloque *libres;                        // solo la toca su hilo
    alignas(64) _Atomic(struct bloque *) buzon;   // aquí dejan bloques los demás
};

// Cada trozo de 64 KiB empieza en un múltiplo de 64 KiB y lleva escrito de quién es.
struct trozo { alignas(MIDE) struct monton *amo; };

static void *pedir(struct monton *mio) {
    if (mio->libres == nullptr) mio->libres = atomic_exchange(&mio->buzon, nullptr);
    if (mio->libres == nullptr) {
        struct trozo *t = aligned_alloc(TROZO, TROZO);
        t->amo = mio;
        trozos++;
        for (size_t i = sizeof *t; i < TROZO; i += MIDE) {
            struct bloque *b = (struct bloque *)((char *)t + i);
            b->siguiente = mio->libres;
            mio->libres = b;
        }
    }
    struct bloque *b = mio->libres;
    mio->libres = b->siguiente;
    return b;
}

// region: mandar
constexpr int LOTE = 64;

struct pendientes {
    struct bloque *primero, *ultimo;
    int cuantos;
};

// Engancha al buzón una lista entera, desde `primero` hasta `ultimo`, con una sola escritura.
static void al_buzon(struct monton *amo, struct bloque *primero, struct bloque *ultimo) {
    ultimo->siguiente = atomic_load(&amo->buzon);
    while (!atomic_compare_exchange_weak(&amo->buzon, &ultimo->siguiente, primero)) {}
    envios++;
}

static void mandar_por_lotes(struct pendientes *mios, void *p) {
    struct bloque *b = p;
    if (mios->cuantos == 0) mios->ultimo = b;
    b->siguiente = mios->primero;
    mios->primero = b;
    mios->cuantos++;
    if (mios->cuantos < LOTE) return;
    struct trozo *t = (struct trozo *)((uintptr_t)p & ~(TROZO - 1));
    al_buzon(t->amo, mios->primero, mios->ultimo);
    *mios = (struct pendientes){};
}
// endregion

static struct monton del_productor;
static struct bloque *bandeja[BLOQUES];
static pthread_barrier_t turno;
static bool por_lotes;

static void *consumir(void *) {
    struct pendientes mios = {};
    for (int ronda = 0; ronda < RONDAS; ronda++) {
        pthread_barrier_wait(&turno);
        for (int i = 0; i < BLOQUES; i++) {
            if (por_lotes) mandar_por_lotes(&mios, bandeja[i]);
            else al_buzon(&del_productor, bandeja[i], bandeja[i]);
        }
        pthread_barrier_wait(&turno);
    }
    return nullptr;
}

int main(void) {
    for (int caso = 0; caso < 2; caso++) {
        por_lotes = caso == 1;
        del_productor = (struct monton){};
        envios = 0;
        trozos = 0;
        pthread_barrier_init(&turno, nullptr, 2);
        pthread_t consumidor;
        pthread_create(&consumidor, nullptr, consumir, nullptr);
        for (int ronda = 0; ronda < RONDAS; ronda++) {
            for (int i = 0; i < BLOQUES; i++) memset(bandeja[i] = pedir(&del_productor), 1, MIDE);
            pthread_barrier_wait(&turno);
            pthread_barrier_wait(&turno);
        }
        pthread_join(consumidor, nullptr);
        pthread_barrier_destroy(&turno);
        printf("%-14s %7ld escrituras en el buzón, trozos pedidos al sistema: %zu\n",
               por_lotes ? "de 64 en 64" : "de uno en uno", envios, trozos);
    }
}
