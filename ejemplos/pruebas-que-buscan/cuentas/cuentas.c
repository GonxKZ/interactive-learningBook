#include "cuentas.h"
#include <stdckdint.h>
#include <stddef.h>

static cuenta sale(int64_t valor) {
    return (cuenta){ valor, NULL };
}
static cuenta falla(const char *motivo) {
    return (cuenta){ 0, motivo };
}

static cuenta suma(int64_t a, int64_t b) {
    int64_t r;
    return ckd_add(&r, a, b) ? falla("desbordamiento") : sale(r);
}
static cuenta resta(int64_t a, int64_t b) {
    int64_t r;
    return ckd_sub(&r, a, b) ? falla("desbordamiento") : sale(r);
}
static cuenta por(int64_t a, int64_t b) {
    int64_t r;
    return ckd_mul(&r, a, b) ? falla("desbordamiento") : sale(r);
}

// region: division
static cuenta entre(int64_t a, int64_t b) {
    if (b == 0) return falla("division-por-cero");
    if (a == INT64_MIN && b == -1) return falla("desbordamiento");
    return sale(a / b);
}

/** Lo que sobra al dividir. Lleva el signo de `a`. */
static cuenta resto(int64_t a, int64_t b) {
    if (b == 0) return falla("division-por-cero");
    return sale(a % b);
}
// endregion

cuenta opera(char signo, int64_t a, int64_t b) {
    switch (signo) {
        case '+': return suma(a, b);
        case '-': return resta(a, b);
        case '*': return por(a, b);
        case '/': return entre(a, b);
        default: return resto(a, b);
    }
}
