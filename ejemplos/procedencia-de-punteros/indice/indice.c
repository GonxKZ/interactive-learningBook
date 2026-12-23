extern int x[1], y[1];

int f(long i) {
    y[0] = 2;
    x[i] = 11;
    return y[0];
}
