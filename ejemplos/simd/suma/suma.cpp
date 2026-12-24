// region: suma
float suma(const float* v, int n) {
    float total = 0;
    for (int i = 0; i < n; ++i) total += v[i];
    return total;
}
// endregion
