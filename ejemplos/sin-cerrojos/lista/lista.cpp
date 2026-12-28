#include <array>
#include <print>
#include <random>
#include <thread>
#include "lista.h"

constexpr int hilos = 4;
constexpr int veces = 300'000;
constexpr int claves = 8;

template <bool marca>
void prueba(const char* nombre) {
    Lista<marca> lista;
    // region: cuentas
    // Por clave, las veces que ha entrado menos las que ha salido.
    std::array<std::atomic<int>, claves> cuenta{};
    std::vector<Nodo> nodos(hilos * veces);
    auto hilo = [&](int h) {
        std::minstd_rand azar(h + 1);
        for (int k = 0; k < veces; ++k) {
            int clave = static_cast<int>(azar() >> 8) % claves;
            Nodo& n = nodos[h * veces + k];
            n.clave = clave;
            if (azar() >> 8 & 1) cuenta[clave] += lista.mete(&n);
            else cuenta[clave] -= lista.quita(clave);
        }
    };
    // endregion
    {
        std::vector<std::jthread> equipo;
        for (int h = 0; h < hilos; ++h) equipo.emplace_back(hilo, h);
    }
    std::println("{}", nombre);
    std::print("  clave         ");
    for (int c = 0; c < claves; ++c) std::print("{:>5}", c);
    std::print("\n  entra - sale  ");
    for (auto& c : cuenta) std::print("{:>5}", c.load());
    std::print("\n  en la lista   ");
    for (int c = 0; c < claves; ++c)
        std::print("{:>5}", lista.esta(c) ? 1 : 0);
    std::println("");
}

int main() {
    prueba<false>("quitar en un paso");
    prueba<true>("quitar en dos pasos");
}
