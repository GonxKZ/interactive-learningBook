#include <pthread.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

constexpr int BLOQUES = 1000;
constexpr int MIDE = 64;
constexpr int RONDAS = 1000;
constexpr size_t TROZO = 65536;

// region: monton
struct bloque { struct bloque *siguiente; };

struct monton {
    struct bloque *libres;                        // solo la toca su hilo
    alignas(64) _Atomic(struct bloque *) buzon;   // aquí dejan bloques los demás
};

// Cada trozo de 64 KiB empieza en un múltiplo de 64 KiB y lleva escrito de quién es.
struct trozo { alignas(MIDE) struct monton *amo; };
// endregion

// region: pedir
static void *pedir(struct monton *mio) {
    if (mio->libres == nullptr) mio->libres = atomic_exchange(&mio->buzon, nullptr);
    if (mio->libres == nullptr) {
        struct trozo *t = aligned_alloc(TROZO, TROZO);
        t->amo = mio;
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
// endregion

// region: quedarselo
static void quedarselo(struct monton *mio, void *p) {
    struct bloque *b = p;
    b->siguiente = mio->libres;
    mio->libres = b;
}
// endregion

// region: mandarlo
static void mandarlo_a_su_amo(struct monton *mio, void *p) {
    struct trozo *t = (struct trozo *)((uintptr_t)p & ~(TROZO - 1));
    if (t->amo == mio) return quedarselo(mio, p);
    struct bloque *b = p;
    b->siguiente = atomic_load(&t->amo->buzon);
    while (!atomic_compare_exchange_weak(&t->amo->buzon, &b->siguiente, b)) {}
}
// endregion

static struct monton del_productor, del_consumidor;
static void *bandeja[BLOQUES];
static pthread_barrier_t turno;
static const char *modo;

static void *consumir(void *) {
    for (int ronda = 1; ronda <= RONDAS; ronda++) {
        pthread_barrier_wait(&turno);
        for (int i = 0; i < BLOQUES; i++) {
            if (strcmp(modo, "malloc") == 0) free(bandeja[i]);
            else if (strcmp(modo, "se-lo-queda") == 0) quedarselo(&del_consumidor, bandeja[i]);
            else mandarlo_a_su_amo(&del_consumidor, bandeja[i]);
        }
        pthread_barrier_wait(&turno);
    }
    return nullptr;
}

static long residente(void) {
    long total, residente = 0;
    FILE *f = fopen("/proc/self/statm", "r");
    if (fscanf(f, "%ld %ld", &total, &residente) != 2) residente = 0;
    fclose(f);
    return residente * sysconf(_SC_PAGESIZE) / 1024;
}

int main(int, char **argumentos) {
    modo = argumentos[1];
    pthread_barrier_init(&turno, nullptr, 2);
    pthread_t consumidor;
    pthread_create(&consumidor, nullptr, consumir, nullptr);
    long antes = residente();
    printf("%s\n", modo);
    for (int ronda = 1; ronda <= RONDAS; ronda++) {
        for (int i = 0; i < BLOQUES; i++) {
            bandeja[i] = strcmp(modo, "malloc") == 0 ? malloc(MIDE) : pedir(&del_productor);
            memset(bandeja[i], 1, MIDE);
        }
        pthread_barrier_wait(&turno);   // que los libere el otro
        pthread_barrier_wait(&turno);   // ya no queda ninguno vivo
        if (ronda == 1 || ronda == 10 || ronda == 100 || ronda == 1000)
            printf("  ronda %4d: %6ld KiB más que al empezar\n", ronda, residente() - antes);
    }
    pthread_join(consumidor, nullptr);
}
