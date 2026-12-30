#include <functional>
#include <print>

#include "medir.hpp"

long volatile salida;

[[gnu::noinline]] long usar(std::function<long()> const& g) { return g(); }

template <typename F>
double crear(F f) {
    return mejor_de(200, [&] {
        for (int i = 0; i < 10'000; ++i) {
            std::function<long()> g = f;
            salida = usar(g);
        }
    });
}

int main() {
    long volatile dato = 7;
    long a = dato, b = dato, c = dato;
    double cabe = crear([a, b] { return a + b; });
    double no_cabe = crear([a, b, c] { return a + b + c; });
    std::println("la que no cabe tarda {:.1f} veces lo que la que cabe", no_cabe / cabe);
}
