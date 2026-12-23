#include <cstddef>
#include <print>

template <typename T, std::size_t N>
T producto(T const (&a)[N], T const (&b)[N]) {
    T suma{};
    for (std::size_t i = 0; i < N; ++i) suma += a[i] * b[i];
    return suma;
}

int main() {
    double const precios[]{1.5, 2.0, 0.5};
    double const cuantos[]{2, 1, 4};
    std::println("{}", producto(precios, cuantos));
#ifdef CORTO
    double const faltan[]{2, 1};
    std::println("{}", producto(precios, faltan));
#endif
}
