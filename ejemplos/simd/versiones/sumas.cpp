// region: suma-dos
void suma_dos(int* a, const int* b, const int* c, int n) {
    for (int i = 0; i < n; ++i) a[i] = b[i] + c[i];
}
// endregion

// region: restrict
void suma_dos_sin_cruces(int* __restrict__ a, const int* b, const int* c, int n) {
    for (int i = 0; i < n; ++i) a[i] = b[i] + c[i];
}
// endregion
