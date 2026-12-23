#include <algorithm>
#include <cmath>
#include <cstdio>
#include <functional>
#include <random>
#include <vector>

#include "contada.hpp"

// region: parando
// Baja el que estaba al final y se para en cuanto encuentra su sitio.
template <class T>
void sacar_parando(std::vector<T>& t) {
    const T x = t.back();
    t.pop_back();
    const std::size_t n = t.size();
    std::size_t i = 0;
    while (2 * i + 1 < n) {
        std::size_t hijo = 2 * i + 1;
        if (hijo + 1 < n && t[hijo + 1] < t[hijo]) ++hijo;
        if (!(t[hijo] < x)) break;
        t[i] = t[hijo];
        i = hijo;
    }
    if (n > 0) t[i] = x;
}
// endregion

// region: al-fondo
// Baja el hueco hasta una hoja sin mirar a quién hay que colocar, y después lo sube lo que haga falta.
template <class T>
void sacar_al_fondo(std::vector<T>& t) {
    const T x = t.back();
    t.pop_back();
    const std::size_t n = t.size();
    std::size_t i = 0;
    while (2 * i + 1 < n) {
        std::size_t hijo = 2 * i + 1;
        if (hijo + 1 < n && t[hijo + 1] < t[hijo]) ++hijo;
        t[i] = t[hijo];
        i = hijo;
    }
    for (; i > 0 && x < t[(i - 1) / 2]; i = (i - 1) / 2) t[i] = t[(i - 1) / 2];
    if (n > 0) t[i] = x;
}
// endregion

template <class Saca>
void probar(const char* nombre, std::vector<Contada> t, Saca saca) {
    const double n = double(t.size());
    const auto mayor = [](const Contada& a, const Contada& b) { return b < a; };
    std::make_heap(t.begin(), t.end(), mayor);
    Contada::a_cero();
    while (!t.empty()) saca(t);
    std::printf("%-22s %14.1f %12.1f\n", nombre, double(Contada::comparaciones) / n, double(Contada::movimientos) / n);
}

int main() {
    std::mt19937 azar(1964);
    std::vector<Contada> t(1'000'000);
    for (Contada& x : t) x.valor = int(azar() >> 1);
    std::printf("al sacar un millón     comparaciones  movimientos\n");
    probar("parando", t, sacar_parando<Contada>);
    probar("hasta el fondo", t, sacar_al_fondo<Contada>);
    probar("std::pop_heap", t, [](std::vector<Contada>& v) {
        std::pop_heap(v.begin(), v.end(), [](const Contada& a, const Contada& b) { return b < a; });
        v.pop_back();
    });
}
