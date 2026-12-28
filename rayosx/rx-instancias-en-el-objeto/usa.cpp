template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

int usa(int a, int b) {
    return maximo(a, b);
}
