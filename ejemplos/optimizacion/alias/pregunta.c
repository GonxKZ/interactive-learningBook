int dos_enteros(int *a, int *b) {
    *a = 1;
    *b = 2;
    return *a;
}

int con_restrict(int *restrict a, int *restrict b) {
    *a = 1;
    *b = 2;
    return *a;
}

int entero_y_float(int *a, float *b) {
    *a = 1;
    *b = 2;
    return *a;
}
