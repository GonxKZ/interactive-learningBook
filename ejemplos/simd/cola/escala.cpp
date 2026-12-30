// region: escala
void suma_escalada(float* __restrict__ y, const float* __restrict__ x, float a, int n) {
    for (int i = 0; i < n; ++i) y[i] += a * x[i];
}
// endregion
