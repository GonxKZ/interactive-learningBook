// region: por-indices
float suma_por_indices(const float* t, const int* cual, int n) {
    float total = 0;
    for (int i = 0; i < n; ++i) total += t[cual[i]];
    return total;
}
// endregion

// region: cuatro-totales
float suma_en_cuatro(const float* t, const int* cual, int n) {
    float a = 0, b = 0, c = 0, d = 0;
    for (int i = 0; i + 4 <= n; i += 4) {
        a += t[cual[i]];
        b += t[cual[i + 1]];
        c += t[cual[i + 2]];
        d += t[cual[i + 3]];
    }
    return (a + b) + (c + d);
}
// endregion
