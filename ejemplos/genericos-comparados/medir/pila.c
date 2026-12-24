#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define PILA(Nombre, T)                                          \
    typedef struct { T* datos; size_t hay, caben; } Nombre;      \
    void Nombre##_meter(Nombre* p, T x) {                        \
        if (p->hay == p->caben) {                                \
            p->caben = p->caben ? 2 * p->caben : 4;              \
            p->datos = realloc(p->datos, p->caben * sizeof(T));  \
        }                                                        \
        p->datos[p->hay++] = x;                                  \
    }                                                            \
    [[gnu::noinline]] int Nombre##_mayores(Nombre const* p,      \
                                           T que) {              \
        int n = 0;                                               \
        for (size_t i = 0; i < p->hay; ++i)                      \
            if (p->datos[i] > que) ++n;                          \
        return n;                                                \
    }

PILA(Enteros, int)

Enteros llenar(long cuantos) {
    Enteros p = {};
    for (long i = 0; i < cuantos; ++i)
        Enteros_meter(&p, (int)(1000 + i * 7919 % 1'000'003));
    return p;
}
double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec + (double)t.tv_nsec / 1e9;
}

int main(void) {
    Enteros muchas = llenar(1'000'000), pocas = llenar(10'000);
    double mejor = 1, fin = ahora() + 3;
    while (ahora() < fin) {
        double antes = ahora();
        int volatile n = Enteros_mayores(&pocas, 500'000);
        double tarda = ahora() - antes;
        if (tarda < mejor) mejor = tarda;
        (void)n;
    }
    double ocupa = (double)(muchas.caben * sizeof(int));
    printf("C %f %f\n", ocupa / 1e6, mejor * 1e6);
}
