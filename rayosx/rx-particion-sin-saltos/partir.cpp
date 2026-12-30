long con_salto(int* v, long n, int pivote) {
    long menores = 0;
    for (long i = 0; i < n; ++i) {
        const int x = v[i];
        if (x < pivote) {
            v[i] = v[menores];
            v[menores] = x;
            ++menores;
        }
    }
    return menores;
}

long sin_salto(int* v, long n, int pivote) {
    long menores = 0;
    for (long i = 0; i < n; ++i) {
        const int x = v[i];
        v[i] = v[menores];
        v[menores] = x;
        menores += x < pivote;
    }
    return menores;
}
