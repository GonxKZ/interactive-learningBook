#pragma once
#include <algorithm>
#include <bit>
#include <cstddef>
#include <utility>

inline std::ptrdiff_t con_heapsort = 0;

// region: partir
/** Pone la mediana de tres en v[0] y parte el resto con dos dedos. Devuelve dónde empiezan los mayores. */
template <class T, class Menor>
std::ptrdiff_t partir(T* v, std::ptrdiff_t n, Menor menor) {
    T &a = v[1], &b = v[n / 2], &c = v[n - 1];
    if (menor(a, b)) std::swap(v[0], menor(b, c) ? b : menor(a, c) ? c : a);
    else std::swap(v[0], menor(a, c) ? a : menor(b, c) ? c : b);

    std::ptrdiff_t i = 1, j = n;
    while (true) {
        while (menor(v[i], v[0])) ++i;
        do --j;
        while (menor(v[0], v[j]));
        if (i >= j) return i;
        std::swap(v[i], v[j]);
        ++i;
    }
}
// endregion

// region: bucle
template <class T, class Menor>
void trocear(T* v, std::ptrdiff_t n, int quedan, Menor menor) {
    while (n > 16) {
        if (quedan-- == 0) {
            con_heapsort += n;
            std::make_heap(v, v + n, menor);
            std::sort_heap(v, v + n, menor);
            return;
        }
        const std::ptrdiff_t corte = partir(v, n, menor);
        trocear(v + corte, n - corte, quedan, menor);
        n = corte;
    }
}
// endregion

/** Mete v[i] en su sitio entre los de su izquierda. Si ya hay uno menor o igual delante, no mira dónde empieza el array. */
template <class T, class Menor>
void insertar(T* v, std::ptrdiff_t i, bool con_cuidado, Menor menor) {
    T x = std::move(v[i]);
    if (con_cuidado && menor(x, v[0])) {
        std::move_backward(v, v + i, v + i + 1);
        v[0] = std::move(x);
        return;
    }
    for (; menor(x, v[i - 1]); --i) v[i] = std::move(v[i - 1]);
    v[i] = std::move(x);
}

// region: introsort
template <class T, class Menor>
void introsort(T* v, std::ptrdiff_t n, Menor menor) {
    if (n < 2) return;
    const int log2 = std::bit_width(static_cast<std::size_t>(n)) - 1;
    trocear(v, n, 2 * log2, menor);
    for (std::ptrdiff_t i = 1; i < n; ++i) insertar(v, i, i < 16, menor);
}
// endregion
