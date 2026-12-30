#pragma once
#include <cstddef>
#include <utility>
#include <vector>

template <class T>
void subir(std::vector<T>& t, std::size_t i) {
    while (i > 0 && t[i] < t[(i - 1) / 2]) {
        std::swap(t[i], t[(i - 1) / 2]);
        i = (i - 1) / 2;
    }
}

// Solo mira las n primeras casillas. Devuelve cuántas veces ha cambiado dos de sitio.
template <class T>
std::size_t bajar(std::vector<T>& t, std::size_t i, std::size_t n) {
    std::size_t cambios = 0;
    while (2 * i + 1 < n) {
        std::size_t hijo = 2 * i + 1;
        if (hijo + 1 < n && t[hijo + 1] < t[hijo]) ++hijo;
        if (!(t[hijo] < t[i])) break;
        std::swap(t[i], t[hijo]);
        ++cambios;
        i = hijo;
    }
    return cambios;
}

// region: uno-a-uno
// Las casillas de la izquierda ya son un montículo, y entra la siguiente.
template <class T>
void uno_a_uno(std::vector<T>& t) {
    for (std::size_t i = 1; i < t.size(); ++i) subir(t, i);
}
// endregion

// region: de-abajo-arriba
// Las hojas ya son montículos de uno. Se juntan de dos en dos, empezando por el último padre.
template <class T>
void de_abajo_arriba(std::vector<T>& t) {
    for (std::size_t i = t.size() / 2; i-- > 0;) bajar(t, i, t.size());
}
// endregion
