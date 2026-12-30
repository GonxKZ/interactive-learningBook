#ifndef DISTANCIA
#define DISTANCIA 1
#endif

// region: distancia
void repite(int* v, int n) {
    constexpr int d = DISTANCIA;
    for (int i = d; i < n; ++i) v[i] = v[i - d] + 1;
}
// endregion
