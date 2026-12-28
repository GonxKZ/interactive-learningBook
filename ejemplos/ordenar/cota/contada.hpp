#pragma once

/** Un número que apunta cada vez que alguien lo compara. */
struct Contada {
    int valor = 0;
    static inline long comparaciones = 0;
};

inline bool operator<(const Contada& a, const Contada& b) {
    ++Contada::comparaciones;
    return a.valor < b.valor;
}
