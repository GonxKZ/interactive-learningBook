// region: dos
void hacia_atras(int* v, int n) {
    for (int i = 6; i < n; ++i) v[i] = v[i - 6] + 1;
}

void hacia_delante(int* v, int n) {
    for (int i = 0; i + 6 < n; ++i) v[i] = v[i + 6] + 1;
}
// endregion
