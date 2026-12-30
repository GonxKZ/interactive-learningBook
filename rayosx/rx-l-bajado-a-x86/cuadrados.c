#include <stdint.h>

extern int64_t presupuesto;
_Noreturn void falla(int clase, int linea, int columna);

int64_t cuadrados(int64_t n) {
    int64_t suma = 0;
    for (int64_t i = 0; i < n; i++) {
        if (presupuesto == 0) falla(4, 7, 5);
        presupuesto -= 1;
        int64_t cuadrado;
        if (__builtin_mul_overflow(i, i, &cuadrado)) falla(1, 8, 25);
        if (__builtin_add_overflow(suma, cuadrado, &suma)) falla(1, 8, 21);
    }
    return suma;
}
