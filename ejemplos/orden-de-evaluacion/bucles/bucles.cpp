int sumar_hasta(int n) {
    int suma = 0;
    for (int i = 1; i <= n; ++i) suma += i;
    return suma;
}

void esperar(int vueltas) {
    int i = 0;
    while (i < vueltas) i = i + 1;
}

void esperar_de_verdad(int vueltas) {
    volatile int i = 0;
    while (i < vueltas) i = i + 1;
}
