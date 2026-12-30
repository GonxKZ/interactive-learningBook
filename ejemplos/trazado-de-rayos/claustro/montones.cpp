// Dónde pierden pocas cubetas.
#include <print>

#include "construir.hpp"

// `n` montones en fila, y cada uno hecho de otros `n` más pequeños.
void monton(Escena& e, int n, V centro, float mide, int hondo) {
    if (hondo == 0) {
        const V a = centro, b = centro + V{mide, 0, mide}, c = centro + V{0, mide, mide};
        e.push_back({a, b, c});
        return;
    }
    for (int i = 0; i < n; ++i) {
        const float x = mide * (static_cast<float>(i) / static_cast<float>(n - 1) - 0.5F);
        const V d = hondo % 3 == 0 ? V{x, 0, 0} : hondo % 3 == 1 ? V{0, x, 0} : V{0, 0, x};
        monton(e, n, centro + d, mide * 0.3F / static_cast<float>(n), hondo - 1);
    }
}

int main() {
    std::print("{:<14}{:>12}", "montones", "triángulos");
    for (const char* k : {"4 cubetas", "16 cubetas", "todos"}) std::print("{:>14}", k);
    std::println("");
    for (const int n : {2, 3, 4, 5, 6, 7, 9}) {
        Escena e;
        int hondo = 0;
        for (long t = 1; t * n <= 20000; t *= n) ++hondo;
        monton(e, n, {0, 0, 0}, 100, hondo);
        std::print("{:<14}{:>12}", n, e.size());
        for (const int K : {4, 16, 0}) {
            const Elige elige = K > 0 ? Elige{[K](Cosas c) { return por_cubetas(c, K); }} : Elige{por_area};
            std::print("{:>14.2f}", Constructor{cosas_de(e), elige, true}.a.coste());
        }
        std::println("");
    }
}
