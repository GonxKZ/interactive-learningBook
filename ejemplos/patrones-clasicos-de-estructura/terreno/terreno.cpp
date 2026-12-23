#include <array>
#include <cstdint>
#include <print>
#include <vector>

// region: terreno
struct Terreno {
    int coste;  // lo que tarda en cruzarse
    bool agua;
    std::array<std::uint8_t, 16 * 16 * 3> dibujo;  // 16 x 16 píxeles
};
// endregion

constexpr int lado = 1000;

// region: mapa
struct Mapa {
    std::array<Terreno, 3> clases{{{1, false, {}},    // hierba
                                   {3, false, {}},    // monte
                                   {2, true, {}}}};   // río
    std::vector<Terreno*> casillas;

    Mapa() {
        for (int y = 0; y < lado; ++y)
            for (int x = 0; x < lado; ++x)
                casillas.push_back(&clases[que_hay(x, y)]);
    }
    Mapa(const Mapa&) = delete;  // las casillas señalan a estas clases
    static std::size_t que_hay(int x, int y) {
        if (x >= 400 + y / 9 && x < 406 + y / 9) return 2;
        return (x * 7 + y * 13) % 10 == 0 ? 1 : 0;
    }
    Terreno& en(int x, int y) { return *casillas[y * lado + x]; }
};
// endregion

int main(int argc, char**) {
    Mapa mapa;
    if (argc > 1) {
        // region: llueve
        mapa.en(10, 20).coste = 5;  // aquí ha llovido
        int embarradas = 0;
        for (const Terreno* t : mapa.casillas) embarradas += t->coste == 5;
        // endregion
        std::println("ha llovido en 1 casilla y se han embarrado {}",
                     embarradas);
        return 0;
    }
    constexpr double casillas = lado * lado;
    std::println("un terreno ocupa {} bytes, y hay {} casillas",
                 sizeof(Terreno), lado * lado);
    std::println("uno en cada casilla      {:6.0f} MB",
                 casillas * sizeof(Terreno) / 1e6);
    std::println("un puntero al que toca   {:6.0f} MB y {} bytes",
                 casillas * sizeof(Terreno*) / 1e6, sizeof mapa.clases);
    std::println("un número de un byte     {:6.0f} MB y {} bytes",
                 casillas / 1e6, sizeof mapa.clases);
}
