int ultimo_uno(int k) {
    return k & -k;
}

int sin_ultimo_uno(int k) {
    return k & (k - 1);
}
