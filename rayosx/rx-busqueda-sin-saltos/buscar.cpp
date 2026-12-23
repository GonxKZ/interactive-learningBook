#include <algorithm>
#include <cstddef>

const int* con_saltos(const int* t, std::size_t n, int x) {
    return std::lower_bound(t, t + n, x);
}

const int* sin_saltos(const int* t, std::size_t n, int x) {
    while (n > 1) {
        const std::size_t mitad = n / 2;
        t += (t[mitad - 1] < x) * mitad;
        n -= mitad;
    }
    return t;
}
