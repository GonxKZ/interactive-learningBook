#pragma once
#include <cstddef>
#include <utility>
#include <vector>

// region: ordenar
// Aquí el mayor va arriba, para que al salir pueda quedarse al final.
template <class T>
void bajar(std::vector<T>& t, std::size_t i, std::size_t n) {
    while (2 * i + 1 < n) {
        std::size_t hijo = 2 * i + 1;
        if (hijo + 1 < n && t[hijo] < t[hijo + 1]) ++hijo;
        if (!(t[i] < t[hijo])) break;
        std::swap(t[i], t[hijo]);
        i = hijo;
    }
}

template <class T>
void heapsort(std::vector<T>& t) {
    for (std::size_t i = t.size() / 2; i-- > 0;) bajar(t, i, t.size());
    for (std::size_t n = t.size(); n > 1; --n) {
        std::swap(t[0], t[n - 1]);
        bajar(t, 0, n - 1);
    }
}
// endregion
