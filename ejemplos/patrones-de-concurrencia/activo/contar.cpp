#include <cstdlib>
#include <new>
#include <print>

#include "fijo.hpp"

static std::atomic<long> peticiones = 0;
[[gnu::noinline]] void* operator new(std::size_t n) {
    ++peticiones;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
[[gnu::noinline]] void operator delete(void* p) noexcept { std::free(p); }
[[gnu::noinline]] void operator delete(void* p, std::size_t) noexcept {
    std::free(p);
}

int main() {
    constexpr int CUANTAS = 1000;
    long suma = 0;
    {
        // region: usa
        Analista analista;
        std::future<int> esta = analista.analiza(64);
        // aquí se puede hacer otra cosa
        suma += esta.get();
        // endregion
        const long antes = peticiones;
        for (int i = 0; i < CUANTAS; ++i) suma += analista.analiza(i).get();
        std::println("con futuros: {:.2f} peticiones de memoria por llamada",
                     double(peticiones - antes) / CUANTAS);
    }
    {
        AnalistaFijo analista;
        const long antes = peticiones;
        for (int i = 0; i < CUANTAS; ++i)
            suma -= analista.recoge(analista.analiza(Posicion(i)));
        std::println("con sitios fijos: {:.2f}",
                     double(peticiones - antes) / CUANTAS);
    }
    std::println("dicen lo mismo: {}", suma == puntua(64));
}
