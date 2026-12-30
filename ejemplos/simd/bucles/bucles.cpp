struct Nodo {
    int dato;
    const Nodo* siguiente;
};
double raiz(double x);

// region: bucles
int suma_enteros(const int* v, int n) {
    int total = 0;
    for (int i = 0; i < n; ++i) total += v[i];
    return total;
}

void acumula(int* v, int n) {
    for (int i = 1; i < n; ++i) v[i] += v[i - 1];
}

int hasta_el_cero(const int* v) {
    int i = 0;
    while (v[i] != 0) ++i;
    return i;
}

int suma_lista(const Nodo* nodo) {
    int total = 0;
    for (; nodo; nodo = nodo->siguiente) total += nodo->dato;
    return total;
}

void raices(double* v, int n) {
    for (int i = 0; i < n; ++i) v[i] = raiz(v[i]);
}
// endregion
