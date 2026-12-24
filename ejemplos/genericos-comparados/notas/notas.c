#include <stdio.h>
#include <stdlib.h>

#define PILA(Nombre, T)                                          \
    typedef struct { T* datos; size_t hay, caben; } Nombre;      \
    void Nombre##_meter(Nombre* p, T x) {                        \
        if (p->hay == p->caben) {                                \
            p->caben = p->caben ? 2 * p->caben : 4;              \
            p->datos = realloc(p->datos, p->caben * sizeof(T));  \
        }                                                        \
        p->datos[p->hay++] = x;                                  \
    }                                                            \
    T Nombre##_maximo(Nombre const* p) {                         \
        T m = p->datos[0];                                       \
        for (size_t i = 1; i < p->hay; ++i)                      \
            if (p->datos[i] > m) m = p->datos[i];                \
        return m;                                                \
    }

PILA(Enteros, int)

int main(void) {
    Enteros notas = {};
    Enteros_meter(&notas, "nueve");
    Enteros_meter(&notas, 7);
    Enteros_meter(&notas, 10);
    printf("%d\n", Enteros_maximo(&notas));
    free(notas.datos);
}
