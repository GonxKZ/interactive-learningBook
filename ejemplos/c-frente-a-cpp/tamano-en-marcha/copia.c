int ultimo(int n) {
    int copia[n];
    for (int i = 0; i < n; i++) copia[i] = i;
    return copia[n - 1];
}
