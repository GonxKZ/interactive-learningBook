// Mil personajes con su animación. En cada fotograma, cada uno busca entre
// qué dos claves está. Tres maneras de guardarlas y de buscar.
#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <print>
#include <random>
#include <span>
#include <string_view>
#include <vector>

constexpr std::size_t PERSONAJES = 1000, CLAVES = 600;
constexpr float DT = 1.0F / 60, CADA = 0.1F;

void pasa_el_resto_del_juego() {
    static std::vector<unsigned char> otras_cosas(std::size_t{1} << 23);
    for (std::size_t i = 0; i < otras_cosas.size(); i += 64) ++otras_cosas[i];
}

// region: claves
struct Clave {
    float t;
    std::array<float, 10> postura;  // posición, escala y giro
};

// Enteras, una detrás de otra.
std::size_t busca(std::span<const Clave> claves, float t) {
    const auto despues =
        std::ranges::upper_bound(claves, t, {}, &Clave::t);
    return std::size_t(despues - claves.begin()) - 1;
}

// Los tiempos, en su propio array.
std::size_t busca(std::span<const float> tiempos, float t) {
    return std::size_t(std::ranges::upper_bound(tiempos, t) -
                       tiempos.begin()) - 1;
}

// Desde donde se quedó en el fotograma anterior.
std::size_t sigue(std::span<const float> tiempos, float t,
                  std::size_t desde) {
    while (desde + 1 < tiempos.size() && tiempos[desde + 1] <= t) ++desde;
    return desde;
}
// endregion

struct Personaje {
    std::vector<Clave> claves;
    std::vector<float> tiempos;
};
struct Va {
    float t;
    std::uint32_t clave;
};

[[gnu::noinline]] void mide_enteras(std::span<const Personaje> p,
                                    std::span<Va> van) {
    for (std::size_t i = 0; i < p.size(); ++i)
        van[i].clave = std::uint32_t(busca(p[i].claves, van[i].t));
}
[[gnu::noinline]] void mide_tiempos(std::span<const Personaje> p,
                                    std::span<Va> van) {
    for (std::size_t i = 0; i < p.size(); ++i)
        van[i].clave = std::uint32_t(busca(p[i].tiempos, van[i].t));
}
[[gnu::noinline]] void mide_siguiendo(std::span<const Personaje> p,
                                      std::span<Va> van) {
    for (std::size_t i = 0; i < p.size(); ++i)
        van[i].clave =
            std::uint32_t(sigue(p[i].tiempos, van[i].t, van[i].clave));
}

int main(int argc, char** argv) {
    std::mt19937 azar{60};
    std::vector<Personaje> todos(PERSONAJES);
    std::vector<Va> salen;
    for (Personaje& p : todos) {
        for (std::size_t k = 0; k < CLAVES; ++k) {
            p.tiempos.push_back(float(k) * CADA);
            p.claves.push_back({p.tiempos.back(), {}});
        }
        const float t = float(azar() % 58'000) / 1000;
        salen.push_back({t, std::uint32_t(busca(p.tiempos, t))});
    }
    const auto anda = [&](std::string_view como, int fotogramas) {
        std::vector<Va> van = salen;
        std::uint64_t suma = 0;
        for (int f = 0; f < fotogramas; ++f) {
            for (Va& v : van) v.t += DT;
            pasa_el_resto_del_juego();
            if (como == "enteras") mide_enteras(todos, van);
            if (como == "tiempos") mide_tiempos(todos, van);
            if (como == "siguiendo") mide_siguiendo(todos, van);
            for (const Va& v : van) suma = suma * 31 + v.clave;
        }
        return suma;
    };
    if (argc > 1) {
        anda(argv[1], 10);
        return 0;
    }
    std::println("las tres encuentran las mismas: {}",
                 anda("enteras", 60) == anda("tiempos", 60) &&
                     anda("tiempos", 60) == anda("siguiendo", 60));
}
