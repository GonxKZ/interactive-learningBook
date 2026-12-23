#include <print>
#include <random>
#include <thread>

#include "monton.hpp"

constexpr int HILOS = 6, PETICIONES = 5000, EN_VUELO = 3;

// Lo que pide un hilo en un fotograma: de 16 bytes a 4 KiB, más veces poco.
std::size_t pedir_todo(Monton& m, Etiqueta e, unsigned semilla) {
    Bolsa bolsa{m, e};
    std::mt19937 azar{semilla};
    std::size_t total = 0;
    for (int i = 0; i < PETICIONES; ++i) {
        std::size_t bytes = std::size_t{16} << azar() % 9;
        *static_cast<std::byte*>(bolsa.pedir(bytes)) = std::byte{1};
        total += bytes;
    }
    return total;
}

int main() {
    Monton m{64};
    std::println("fotograma   pedido      bloques   ocupados en total");
    long peticiones = 0;
    for (unsigned n = 1; n <= 6; ++n) {
        if (n > EN_VUELO) m.liberar(n - EN_VUELO);  // la GPU ya ha acabado con él
        const std::size_t antes = m.ocupados();
        std::size_t bytes[HILOS] = {};
        {
            std::vector<std::jthread> equipo;
            for (unsigned h = 0; h < HILOS; ++h)
                equipo.emplace_back(
                    [&, h] { bytes[h] = pedir_todo(m, n, n * 100 + h); });
        }
        std::size_t total = 0;
        for (std::size_t b : bytes) total += b;
        peticiones += HILOS * PETICIONES;
        std::println("{:5}{:12.1f} MiB{:8}{:12} ({} MiB)", n,
                     static_cast<double>(total) / (1024 * 1024),
                     m.ocupados() - antes, m.ocupados(), m.ocupados() * 2);
    }
    std::println("{} peticiones, {} veces el cerrojo", peticiones, m.veces_cerrojo);
}
