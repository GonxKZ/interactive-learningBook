#include "cuentas.hpp"

struct Totales {
    double suma, pesos;
};

// region: dos
Totales suma_con_pesos(const double* v, const double* pesos, int n) {
    Totales t{0, 0};
    for (int i = 0; i < n; ++i) {
        t.suma += pesos[i] * cuadrado(v[i]);
        t.pesos += pesos[i];
    }
    return t;
}
// endregion

[[gnu::ms_abi]] Totales suma_con_pesos_en_windows(const double* v, const double* pesos, int n) {
    Totales t{0, 0};
    for (int i = 0; i < n; ++i) {
        t.suma += pesos[i] * cuadrado_en_windows(v[i]);
        t.pesos += pesos[i];
    }
    return t;
}
