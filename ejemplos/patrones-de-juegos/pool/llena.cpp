#include <algorithm>
#include <array>
#include <cstdint>
#include <print>
#include <random>
#include <string>
#include <vector>

struct Chispa {
    int queda = 0;
    std::uint32_t color = 0;
    bool humo = false;
};

// region: sucia
// Reutiliza la primera muerta. Se olvida de una cosa.
Chispa& enciende(std::array<Chispa, 4>& r, std::uint32_t color) {
    Chispa& c = *std::ranges::find(r, 0, &Chispa::queda);
    c.queda = 60;
    c.color = color;
    return c;
}
// endregion

// region: llena
// Una explosión de `piden` chispas cuando la reserva está casi llena.
void explota(const char* como, int caben, int vivas, int piden) {
    std::mt19937 azar{8};
    std::vector<int> r(std::size_t(caben), 0);
    for (int i = 0; i < vivas; ++i) r[std::size_t(i)] = 1 + int(azar() % 90);
    int nuevas = 0, cortadas = 0, les_quedaba = 0;
    for (int i = 0; i < piden; ++i) {
        auto sitio = std::ranges::find(r, 0);
        if (sitio == r.end()) {
            if (como[0] == 'n') continue;         // no se crea
            sitio = std::ranges::min_element(r);  // se quita la que menos queda
            les_quedaba += *sitio;
            ++cortadas;
        }
        *sitio = 90;
        ++nuevas;
    }
    std::println("{:<22}{:>8}{:>10}{:>14}", como, nuevas, cortadas,
                 cortadas == 0 ? 0 : les_quedaba / cortadas);
}
// endregion

int main() {
    // region: usa
    std::array<Chispa, 4> r;
    Chispa& de_goma = enciende(r, 0x111111);
    de_goma.humo = true;
    de_goma.queda = 0;  // se apaga
    const Chispa& de_soplete = enciende(r, 0xFFCC00);
    std::println("la del soplete echa humo: {}", de_soplete.humo);
    // endregion
    std::println("\n{:<22}{:>8}{:>10}{:>14}", "piden 300, caben 100", "nacen",
                 "cortadas", "les quedaba");
    explota("no se crea", 2000, 1900, 300);
    explota("se quitan las viejas", 2000, 1900, 300);
}
