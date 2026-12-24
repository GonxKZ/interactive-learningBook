#pragma once
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <new>
#include <random>
#include <utility>

inline long peticiones = 0;
void* operator new(std::size_t n) { return ++peticiones, std::malloc(n); }
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

inline std::mt19937 azar{7};

template <typename Fabrica>
auto crecer(Fabrica f, int hojas) -> decltype(f.numero()) {
    if (hojas == 1) return f.numero();
    if (azar() % 2) {
        int unas = 1 + int(azar() % (hojas - 1));
        auto a = crecer(f, unas);
        return f.suma(std::move(a), crecer(f, hojas - unas));
    }
    return f.producto(crecer(f, hojas - 1), f.numero());
}

template <typename Fabrica>
void medir(char const* nombre, Fabrica f, auto valor) {
    peticiones = 0;
    auto arbol = crecer(f, 100'000);
    long pedidas = peticiones;
    double mejor = 1e9;
    for (int vez = 0; vez < 100; ++vez) {
        auto antes = std::chrono::steady_clock::now();
        long volatile total = valor(arbol);
        std::chrono::duration<double, std::micro> tarda =
            std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, tarda.count());
        (void)total;
    }
    std::printf("%s %ld %.0f\n", nombre, pedidas, mejor);
}
