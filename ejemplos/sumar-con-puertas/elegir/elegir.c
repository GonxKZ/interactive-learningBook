int elegir(int cual, int a, int b) {
    return cual ? b : a;
}

int valor_o_cero(const int *p) {
    return p ? *p : 0;
}
