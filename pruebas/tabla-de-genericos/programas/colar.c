#include <stdio.h>
#define PILA(Pila, T)                                                   \
    typedef struct { T datos[4]; int n; } Pila;                         \
    void Pila##_meter(Pila *p, T x) { p->datos[p->n++] = x; }           \
    T Pila##_ultimo(Pila *p) { return p->datos[p->n - 1]; }
PILA(Numeros, NUMERO)
int main(void) {
    Numeros p = {0};
    Numeros_meter(&p, 7);
    Numeros_meter(&p, "nueve");
    printf("%d\n", (int)Numeros_ultimo(&p) + 1);
}
