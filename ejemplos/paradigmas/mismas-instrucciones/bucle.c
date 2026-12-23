int energia_a_la_derecha(const int v[], int n) {
    int suma = 0;
    for (int i = 0; i < n; i++) {
        if (v[i] > 0) {
            suma += v[i] * v[i];
        }
    }
    return suma;
}
