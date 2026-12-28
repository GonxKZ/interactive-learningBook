#include "bucles.h"
#include "seno.h"

// region: recibido
void recibido(const float* x, float* y, long n, int terminos) {
    for (long i = 0; i < n; i++) y[i] = seno(x[i], terminos);
}
// endregion

// region: fijo
void fijo(const float* x, float* y, long n) {
    for (long i = 0; i < n; i++) y[i] = seno(x[i], 10);
}
// endregion
