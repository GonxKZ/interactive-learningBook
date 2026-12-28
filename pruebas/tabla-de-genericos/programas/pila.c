#include <stdio.h>
typedef struct { const char *nombre; int edad; } Persona;
#define PILA(Pila, T)                                                   \
    typedef struct { T datos[4]; int n; } Pila;                         \
    __attribute__((noinline)) void Pila##_meter(Pila *p, T x) { p->datos[p->n++] = x; }
PILA(Enteros, int)
PILA(Decimales, double)
PILA(Textos, const char *)
PILA(Personas, Persona)
int main(void) {
    void *codigos[] = {(void *)Enteros_meter, (void *)Decimales_meter, (void *)Textos_meter, (void *)Personas_meter};
    for (int i = 0; i < 4; ++i)
        for (int j = i + 1; j < 4; ++j) printf("%d %d %s\n", i, j, codigos[i] == codigos[j] ? "mismo" : "otro");
}
