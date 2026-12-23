#include <pthread.h>
#include <stdio.h>

enum { VUELTAS = 5'000'000 };

struct estado {
    unsigned par : 1;
#ifdef SEPARADOS
    unsigned : 0;
#endif
    unsigned vueltas : 31;
};

static struct estado e;

static void *parpadear(void *) {
    for (int i = 0; i < VUELTAS; i++) e.par = !e.par;
    return nullptr;
}

static void *contar(void *) {
    for (int i = 0; i < VUELTAS; i++) e.vueltas++;
    return nullptr;
}

int main(void) {
    pthread_t uno, otro;
    pthread_create(&uno, nullptr, parpadear, nullptr);
    pthread_create(&otro, nullptr, contar, nullptr);
    pthread_join(uno, nullptr);
    pthread_join(otro, nullptr);
    printf("vueltas: %u\n", e.vueltas);
}
