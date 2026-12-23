int energia_a_la_derecha(const int v[], int n) {
    int i = 0;
    int suma = 0;
otra:
    if (i >= n) goto fin;
    if (v[i] <= 0) goto siguiente;
    suma += v[i] * v[i];
siguiente:
    i++;
    goto otra;
fin:
    return suma;
}
