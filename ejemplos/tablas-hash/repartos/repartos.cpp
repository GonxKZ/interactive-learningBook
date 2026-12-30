#include <algorithm>
#include <array>
#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>

using Clave = std::uint32_t;

// region: funciones
// Lo que queda al dividir entre una potencia de dos: los diez bits de abajo.
unsigned bits_bajos(Clave k) { return k % 1024; }

// Lo que queda al dividir entre un número primo.
unsigned primo(Clave k) { return k % 1021; }

// Los diez bits de arriba de un producto de 32 bits.
unsigned producto(Clave k) { return (k * 4102541685u) >> 22; }
// endregion

// region: mirar
struct Reparto {
    long usadas;
    int mayor;
};

template <class Funcion>
Reparto repartir(const std::vector<Clave>& claves, Funcion h) {
    std::array<int, 1024> cuantas{};
    for (Clave k : claves) ++cuantas[h(k)];
    return {1024 - std::ranges::count(cuantas, 0), std::ranges::max(cuantas)};
}
// endregion

int main() {
    std::vector<Clave> seguidas, de64, de1021, azar;
    std::mt19937 dado(7);
    for (Clave i = 0; i < 1000; ++i) {
        seguidas.push_back(5000 + i);
        de64.push_back(64 * i);
        de1021.push_back(1021 * i);
        azar.push_back(dado());
    }
    std::puts("casillas usadas / claves en la más llena");
    std::puts("mil claves          k % 1024     k % 1021     producto");
    auto fila = [](const char* nombre, const std::vector<Clave>& claves) {
        std::printf("%s", nombre);
        for (Reparto r : {repartir(claves, bits_bajos), repartir(claves, primo), repartir(claves, producto)})
            std::printf("%6ld / %-4d", r.usadas, r.mayor);
        std::puts("");
    };
    fila("seguidas         ", seguidas);
    fila("de 64 en 64      ", de64);
    fila("de 1021 en 1021  ", de1021);
    fila("al azar          ", azar);
}
