#include <array>
#include <cstddef>
#include <print>

template <std::size_t Filas, std::size_t Columnas>
struct Matriz {
    std::array<std::array<int, Columnas>, Filas> datos{};
};

template <std::size_t F, std::size_t N, std::size_t C>
Matriz<F, C> operator*(Matriz<F, N> const& a, Matriz<N, C> const& b) {
    Matriz<F, C> r;
    for (std::size_t i = 0; i < F; ++i)
        for (std::size_t j = 0; j < C; ++j)
            for (std::size_t k = 0; k < N; ++k) r.datos[i][j] += a.datos[i][k] * b.datos[k][j];
    return r;
}

int main() {
    Matriz<2, 3> a{{{{1, 2, 3}, {4, 5, 6}}}};
    Matriz<3, 1> b{{{{1}, {0}, {2}}}};
    Matriz<2, 1> r = a * b;
    std::println("{} {}", r.datos[0][0], r.datos[1][0]);
#ifdef AL_REVES
    b * a;
#endif
}
