// Las cuatro maneras tienen que dar los mismos bits. Y de paso, en qué byte
// cae cada campo del objeto.
#include <bit>
#include <print>
#include <string_view>

#include "chispas.hpp"

std::uint64_t huella(std::uint64_t h, float f) {
    return (h ^ std::bit_cast<std::uint32_t>(f)) * 1'099'511'628'211U;
}

int main(int argc, char** argv) {
    if (argc > 1 && std::string_view{argv[1]} == "campos") {
        const Chispa una{{0, 0, 0, 0, true}};
        std::println("{:<16}byte   ocupa", "");
        std::println("{:<16}{:>4}{:>8}", "tabla virtual", 0, sizeof(void*));
        PorDentro::donde_estan(una, [](const char* que, auto byte, std::size_t ocupa) {
            std::println("{:<16}{:>4}{:>8}", que, byte, ocupa);
        });
        std::println("en total{:>20}", sizeof una);
        return 0;
    }
    constexpr std::size_t CUANTAS = 400'000;
    const std::vector<Nace> nace = nacen(CUANTAS, 1);
    std::vector<std::unique_ptr<Chispa>> objetos;
    std::vector<Chispa> seguidas{nace.begin(), nace.end()};
    std::vector<Justa> justas;
    Columnas c;
    for (const Nace& n : nace) {
        objetos.push_back(std::make_unique<Chispa>(n));
        justas.push_back({n.x, n.y, n.vx, n.vy, 0});
        c.x.push_back(n.x), c.y.push_back(n.y);
        c.vx.push_back(n.vx), c.vy.push_back(n.vy), c.edad.push_back(0);
    }
    for (int fotograma = 0; fotograma < 10; ++fotograma) {
        for (const auto& una : objetos) una->avanza(DT);
        for (Chispa& una : seguidas) una.avanza(DT);
        avanza(justas, DT);
        avanza(c, DT);
    }
    std::array<std::uint64_t, 4> h;
    h.fill(14'695'981'039'346'656'037U);
    for (std::size_t i = 0; i < CUANTAS; ++i) {
        for (const float f : PorDentro::ahora(*objetos[i])) h[0] = huella(h[0], f);
        for (const float f : PorDentro::ahora(seguidas[i])) h[1] = huella(h[1], f);
        const Justa& j = justas[i];
        for (const float f : {j.x, j.y, j.vx, j.vy, j.edad})
            h[2] = huella(h[2], f);
        for (const float f : {c.x[i], c.y[i], c.vx[i], c.vy[i], c.edad[i]})
            h[3] = huella(h[3], f);
    }
    const std::array como{"objetos con puntero", "objetos seguidos",
                          "solo lo que se usa", "en columnas"};
    for (std::size_t i = 0; i < h.size(); ++i)
        std::println("{:<22}{:016x}", como[i], h[i]);
}
