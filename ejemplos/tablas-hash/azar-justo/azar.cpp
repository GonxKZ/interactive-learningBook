#include <algorithm>
#include <array>
#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>

using u64 = std::uint64_t;
constexpr u64 primo = (u64{1} << 61) - 1;
constexpr unsigned casillas = 1u << 16;

// region: familia
// Un polinomio con los coeficientes sacados al azar. Con dos coeficientes
// es a·k + b, y con cinco la familia es 5-independiente.
template <int Coeficientes>
struct Polinomio {
    std::array<u64, Coeficientes> c;

    explicit Polinomio(std::mt19937_64& azar) {
        for (u64& x : c) x = azar() % primo;
    }

    unsigned operator()(u64 k) const {
        unsigned __int128 suma = 0;
        for (u64 x : c) suma = (suma * k + x) % primo;
        return static_cast<unsigned>(suma) % casillas;
    }
};
// endregion

// region: sondeo
// Mete las claves 1, 2, 3… con sondeo lineal y dice cuántas casillas se han mirado de media.
template <class Funcion>
double miradas(const Funcion& h, unsigned n) {
    std::vector<bool> ocupada(casillas);
    u64 total = 0;
    for (unsigned k = 1; k <= n; ++k) {
        unsigned i = h(k);
        for (++total; ocupada[i]; ++total) i = (i + 1) % casillas;
        ocupada[i] = true;
    }
    return double(total) / n;
}
// endregion

template <int Coeficientes>
void probar() {
    std::mt19937_64 azar(2026);
    std::vector<double> medias;
    for (int vez = 0; vez < 1000; ++vez)
        medias.push_back(miradas(Polinomio<Coeficientes>(azar), casillas / 2));
    std::ranges::sort(medias);
    double suma = 0;
    for (double x : medias) suma += x;
    std::printf("%12d %10.2f %12.2f %12.2f\n", Coeficientes, suma / 1000, medias[989], medias.back());
}

int main() {
    std::puts("mil funciones sacadas al azar, 32768 claves seguidas en 65536 casillas");
    std::puts("coeficientes      media   la 990.ª      la peor");
    probar<2>();
    probar<3>();
    probar<4>();
    probar<5>();
}
