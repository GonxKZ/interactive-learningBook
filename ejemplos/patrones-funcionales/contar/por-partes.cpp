#include <tuple>

#include "recorridos.hpp"

// region: partes
struct Letras {
    long n = 0;
    void mira(char) { ++n; }
};
struct Lineas {
    long n = 0;
    void mira(char c) { n += c == '\n'; }
};
struct Palabras {  // necesita recordar si estaba dentro de una
    long n = 0;
    bool dentro = false;
    void mira(char c) {
        n += !blanco(c) && !dentro;
        dentro = !blanco(c);
    }
};
// endregion

// region: recorre
template <class Parte>
Parte recorre(std::string_view texto, Parte parte) {
    for (const char c : texto) parte.mira(c);
    return parte;
}

template <class... Partes>
struct Juntas {  // varias partes que miran la misma letra
    std::tuple<Partes...> partes;
    void mira(char c) {
        std::apply([c](auto&... p) { (p.mira(c), ...); }, partes);
    }
};
// endregion

// region: usa
Cuentas tres_vueltas(std::string_view texto) {
    return {recorre(texto, Letras{}).n, recorre(texto, Lineas{}).n,
            recorre(texto, Palabras{}).n};
}

Cuentas de_una_vez(std::string_view texto) {
    const auto [letras, lineas, palabras] =
        recorre(texto, Juntas<Letras, Lineas, Palabras>{}).partes;
    return {letras.n, lineas.n, palabras.n};
}
// endregion
