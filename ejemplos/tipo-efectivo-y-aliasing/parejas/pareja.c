#include <stdio.h>
#include <string.h>

typedef int *puntero;
typedef struct { int dentro; } caja;
typedef struct { float fuera; } ajena;
typedef float __attribute__((may_alias)) real_libre;

int f(int *a, B *b) {
    *a = 1;
#ifdef COPIA
    B cero = {0};
    memcpy(b, &cero, sizeof cero);
#else
    *b = (B){0};
#endif
    return *a;
}

int main(void) {
    union { long hueco[2]; int x; } sitio = {{5, 5}};
    printf("%d\n", f(&sitio.x, (B *)&sitio.x));
}
