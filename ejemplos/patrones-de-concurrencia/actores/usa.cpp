#include <malloc.h>

#include <memory>
#include <print>
#include <utility>

#include "actores.hpp"

int main() {
    constexpr int PARTIDAS = 100'000, RONDAS = 12;
    const std::size_t antes = mallinfo2().uordblks;
    std::vector<std::unique_ptr<Partida>> partidas;
    partidas.reserve(PARTIDAS);
    for (int i = 0; i < PARTIDAS; ++i)
        partidas.push_back(std::make_unique<Partida>(nullptr, jugando));
    const std::size_t despues = mallinfo2().uordblks;
    std::println("{} partidas, {} bytes cada una", PARTIDAS,
                 (despues - antes) / PARTIDAS);
    auto uno = std::make_unique<Mensaje>();
    std::println("un mensaje, {} bytes", malloc_usable_size(uno.get()) + 8);
    {
        Reparto reparto{4};
        for (std::uint32_t r = 1; r <= RONDAS; ++r)  // en la décima, mate
            for (auto& p : partidas) reparto.envia(*p, r == 10 ? MATE : r);
        for (bool quedan = true; quedan;) {
            quedan = false;
            for (auto& p : partidas) quedan |= p->buzon.load() != nullptr;
        }
    }
    long jugadas = 0, rechazadas = 0;
    for (auto& p : partidas) jugadas += p->jugadas, rechazadas += p->rechazadas;
    std::println("{} jugadas y {} que llegaron después del mate", jugadas,
                 rechazadas);
}
