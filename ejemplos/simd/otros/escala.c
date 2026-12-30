// region: escala
void suma_escalada(float *restrict y, const float *restrict x, float a, int n) {
#ifdef CON_PREDICADO
#pragma clang loop vectorize_predicate(enable) interleave(disable)
#else
#pragma clang loop interleave(disable)
#endif
    for (int i = 0; i < n; ++i) y[i] += a * x[i];
}
// endregion
