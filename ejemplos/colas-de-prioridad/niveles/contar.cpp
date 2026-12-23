#include <algorithm>
#include <cstdio>
#include <random>
#include <vector>

#include "contada.hpp"

// region: sacar
template <std::size_t D, class T>
void sacar(std::vector<T>& t) {
    const T x = t.back();
    t.pop_back();
    const std::size_t n = t.size();
    std::size_t i = 0;
    while (D * i + 1 < n) {
        std::size_t hijo = D * i + 1;
        for (std::size_t h = hijo + 1; h < std::min(D * i + 1 + D, n); ++h)
            if (t[h] < t[hijo]) hijo = h;
        if (!(t[hijo] < x)) break;
        t[i] = t[hijo];
        i = hijo;
    }
    if (n > 0) t[i] = x;
}
// endregion

// region: subir
template <std::size_t D, class T>
void subir(std::vector<T>& t, std::size_t i) {
    const T x = t[i];
    for (; i > 0 && x < t[(i - 1) / D]; i = (i - 1) / D) t[i] = t[(i - 1) / D];
    t[i] = x;
}
// endregion

template <std::size_t D>
void probar(std::vector<Contada> t) {
    const double n = double(t.size());
    int pisos = 0;
    for (std::size_t i = t.size() - 1; i > 0; i = (i - 1) / D) ++pisos;
    // Lo peor que le puede pasar al meter es que cada uno que llega sea el menor.
    std::vector<Contada> peor(t.size());
    for (std::size_t i = 0; i < peor.size(); ++i) peor[i].valor = -int(i);
    Contada::a_cero();
    for (std::size_t i = 1; i < peor.size(); ++i) subir<D>(peor, i);
    const double meter = double(Contada::comparaciones) / n;

    for (std::size_t i = 1; i < t.size(); ++i) subir<D>(t, i);
    Contada::a_cero();
    while (!t.empty()) sacar<D>(t);
    std::printf("%5zu %7zu %7d %14.1f %14.1f\n", D, std::size_t(n), pisos + 1, meter, double(Contada::comparaciones) / n);
}

int main() {
    std::printf("                       comparaciones\n");
    std::printf("hijos números   pisos   al meter, peor   al sacar\n");
    for (const std::size_t n : {std::size_t{1000}, std::size_t{1'000'000}}) {
        std::mt19937 azar(1964);
        std::vector<Contada> t(n);
        for (Contada& x : t) x.valor = int(azar() >> 1);
        probar<2>(t);
        probar<3>(t);
        probar<4>(t);
        probar<8>(t);
        probar<16>(t);
    }
}
