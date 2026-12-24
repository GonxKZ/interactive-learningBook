// region: positivos
int suma_positivos(const int* v, int n) {
    int total = 0;
    for (int i = 0; i < n; ++i)
        if (v[i] > 0) total += v[i];
    return total;
}
// endregion
