#pragma once
#include <utility>

// Un número que cuenta las veces que se compara y las veces que cambia de sitio.
struct Contada {
    static inline long comparaciones = 0, movimientos = 0;
    int valor = 0;

    Contada() = default;
    Contada(int v) : valor(v) {}
    Contada(const Contada& o) : valor(o.valor) { ++movimientos; }
    Contada& operator=(const Contada& o) {
        valor = o.valor;
        ++movimientos;
        return *this;
    }
    friend bool operator<(const Contada& a, const Contada& b) {
        ++comparaciones;
        return a.valor < b.valor;
    }
    static void a_cero() { comparaciones = movimientos = 0; }
};
