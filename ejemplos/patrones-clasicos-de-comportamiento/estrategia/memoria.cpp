#include "contar.hpp"

#include <cstring>
#include <memory>
#include <print>
#include <vector>
#include "formas.hpp"

// region: bytes
std::uint64_t trozo(const void* objeto, int de) {
    std::uint64_t valor;
    std::memcpy(&valor, static_cast<const char*>(objeto) + de, 8);
    return valor;
}
// endregion

void una() {
    const auto a = std::make_unique<Opacidad>(128);
    const auto b = std::make_unique<Opacidad>(40);
    const auto c = std::make_unique<Multiplicar>();
    std::println("Opacidad ocupa {} y Multiplicar {}", sizeof(Opacidad),
                 sizeof(Multiplicar));
    std::println("bytes 0 a 7, la tabla");
    std::println("  dos Opacidad la comparten:       {}",
                 trozo(a.get(), 0) == trozo(b.get(), 0) ? "sí" : "no");
    std::println("  Opacidad y Multiplicar, también: {}",
                 trozo(a.get(), 0) == trozo(c.get(), 0) ? "sí" : "no");
    std::print("bytes 8 a 15, uno a uno:          ");
    for (int i = 8; i < 12; ++i)
        std::print(" {:02x}", reinterpret_cast<const Canal*>(a.get())[i]);
    std::println(" y cuatro de relleno");
}

void tres() {
    // region: capas
    peticiones = 0, bytes_pedidos = 0;
    std::vector<std::unique_ptr<Mezcla>> capas;
    for (const int cuanta : {40, 128, 200})
        capas.push_back(std::make_unique<Opacidad>(cuanta));
    // endregion
    std::println("tres capas: {} peticiones, {} bytes", peticiones, bytes_pedidos);
    peticiones = 0, bytes_pedidos = 0;
    std::vector<std::unique_ptr<Mezcla>> justas;
    justas.reserve(3);
    for (const int cuanta : {40, 128, 200})
        justas.push_back(std::make_unique<Opacidad>(cuanta));
    std::println("con el sitio reservado: {} peticiones, {} bytes", peticiones,
                 bytes_pedidos);
}

int main(int argc, char**) { argc > 1 ? tres() : una(); }
