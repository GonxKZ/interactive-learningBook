#include <cstdio>
#include <functional>
#include <queue>
#include <random>
#include <vector>

#include "d-ario.hpp"
#include "medir.hpp"

struct DeLaBiblioteca {
    std::priority_queue<std::uint32_t, std::vector<std::uint32_t>, std::greater<>> cola;
    explicit DeLaBiblioteca(std::size_t) {}
    void meter(std::uint32_t x) { cola.push(x); }
    std::uint32_t sacar() {
        const std::uint32_t x = cola.top();
        cola.pop();
        return x;
    }
};

// region: medir
// Se meten n y se sacan todos, y así con cada trozo de la lista. Devuelve los ciclos por número.
template <class Cola>
double ciclos_por_numero(const std::vector<std::uint32_t>& numeros, std::size_t n) {
    std::uint64_t total = 0;
    for (std::size_t trozo = 0; trozo + n <= numeros.size(); trozo += n) {
        Cola cola(n);
        const std::uint64_t antes = ciclos();
        for (std::size_t i = 0; i < n; ++i) cola.meter(numeros[trozo + i]);
        std::uint32_t suma = 0;
        for (std::size_t i = 0; i < n; ++i) suma += cola.sacar();
        total += ciclos() - antes;
        usar(suma);
    }
    return double(total) / double(numeros.size());
}
// endregion

int main() {
    fijar();
    constexpr std::size_t MIL = 1 << 10, MILLON = 1 << 20;
    std::mt19937 azar(1964);
    std::vector<std::uint32_t> todos(8 * MILLON);
    for (std::uint32_t& x : todos) x = std::uint32_t(azar());
    const std::vector<std::uint32_t> primeros(todos.begin(), todos.begin() + MILLON);

    for (int tanda = 0; tanda < 6; ++tanda)
        for (const std::size_t n : {MIL, 64 * MIL, MILLON, 8 * MILLON}) {
            const auto fila = [&]<class Cola>(const char* nombre) {
                std::printf("%zu %s %.1f\n", n, nombre, ciclos_por_numero<Cola>(n > MILLON ? todos : primeros, n));
                std::fflush(stdout);
            };
            fila.operator()<DeLaBiblioteca>("std::priority_queue");
#ifndef SOLO_LA_BIBLIOTECA
            fila.operator()<DArio<2, SinSaltos>>("2-hijos-sin-saltos");
            fila.operator()<DArio<2, ConSaltos>>("2-hijos-con-saltos");
            fila.operator()<DArio<4, SinSaltos>>("4-hijos-sin-saltos");
            fila.operator()<DArio<4, ConSaltos>>("4-hijos-con-saltos");
            fila.operator()<DArio<8, SinSaltos>>("8-hijos-sin-saltos");
            fila.operator()<DArio<8, ConSaltos>>("8-hijos-con-saltos");
            fila.operator()<DArio<16, DeGolpe>>("16-hijos-de-golpe");
#endif
        }
}
