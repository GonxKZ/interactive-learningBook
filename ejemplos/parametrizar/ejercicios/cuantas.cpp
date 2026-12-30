template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

double todas(short corto) {
    return maximo(1, 2) + maximo(3u, 4u) + maximo<double>(1, 2.5) + maximo('a', 'b') +
           maximo(1.0, 2.0) + maximo(corto, corto) + maximo(-1, +corto);
}
