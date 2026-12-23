#include "sumas.hpp"
#include "cuentas.hpp"

// region: suma
double suma(const double* v, int n) {
    double total = 0;
    for (int i = 0; i < n; ++i) total += cuadrado(v[i]);
    return total;
}
// endregion

int suma(const int* v, int n) {
    int total = 0;
    for (int i = 0; i < n; ++i) total += cuadrado(v[i]);
    return total;
}

// region: windows
[[gnu::ms_abi]] double suma_en_windows(const double* v, int n) {
    double total = 0;
    for (int i = 0; i < n; ++i) total += cuadrado_en_windows(v[i]);
    return total;
}
// endregion
