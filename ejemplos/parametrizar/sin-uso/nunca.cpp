template <typename T>
void nunca(T x) {
    x.esto_no_existe();
}

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

int usa(int a, int b) { return maximo(a, b); }
double usa(double a, double b) { return maximo(a, b); }
