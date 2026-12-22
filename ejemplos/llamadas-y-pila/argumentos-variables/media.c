#include <stdarg.h>

double media(int cuantos, ...) {
    va_list lista;
    va_start(lista, cuantos);
    double suma = 0;
    for (int i = 0; i < cuantos; i++) suma += va_arg(lista, double);
    va_end(lista);
    return suma / cuantos;
}

double usa(void) {
    return media(3, 1.0, 2.0, 6.0);
}
