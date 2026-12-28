int mezcla(int n, int a, int b) {
    int s = 0;
    for (int i = 0; i < n; i++) s ^= a / b + i;
    return s;
}
