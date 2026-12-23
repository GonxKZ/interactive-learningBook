// Cien mil naves, para que no quepan en la caché. Cada una está en uno
// de cuatro estados, y se trabaja con las que están en el 1.
#include <array>
#include <cstddef>
#include <cstdint>
#include <random>
#include <span>
#include <vector>

constexpr std::size_t FLOTA = 100'000;
constexpr float DT = 1.0F / 64;

struct alignas(64) Fila {
    std::uint32_t nave = 0, estado = 0;
    std::array<float, 14> resto{};
};

inline void trabaja(std::span<Fila> filas) {
    for (Fila& f : filas) f.resto[0] += f.resto[1] * DT;
}

// El estado va dentro de cada nave.
[[gnu::noinline]] inline void mide_dentro(
    std::span<Fila> todas, std::span<const std::uint32_t> mudan) {
    for (const std::uint32_t n : mudan)
        todas[n].estado = (todas[n].estado + 1) % 4;
    for (Fila& f : todas)
        if (f.estado == 1) trabaja({&f, 1});
}

// region: aparte
[[gnu::noinline]] inline void mide_aparte(
    std::span<Fila> todas, std::span<std::uint8_t> estado,
    std::span<const std::uint32_t> mudan) {
    for (const std::uint32_t n : mudan)
        estado[n] = std::uint8_t((estado[n] + 1) % 4);
    for (std::size_t n = 0; n < todas.size(); ++n)
        if (estado[n] == 1) trabaja({&todas[n], 1});
}
// endregion

// region: mudanza
struct PorEstado {
    std::array<std::vector<Fila>, 4> tablas;
    std::vector<std::uint32_t> fila;    // en qué fila está cada nave
    std::vector<std::uint32_t> estado;  // y en qué tabla

    void muda(std::uint32_t nave, std::uint32_t a) {
        std::vector<Fila>& de = tablas[estado[nave]];
        std::vector<Fila>& hacia = tablas[a];
        const std::uint32_t hueco = fila[nave];
        hacia.push_back(de[hueco]);
        de[hueco] = de.back();
        fila[de[hueco].nave] = hueco;
        de.pop_back();
        fila[nave] = std::uint32_t(hacia.size() - 1);
        estado[nave] = a;
    }
};
// endregion

[[gnu::noinline]] inline void mide_tablas(
    PorEstado& p, std::span<const std::uint32_t> mudan) {
    for (const std::uint32_t n : mudan) p.muda(n, (p.estado[n] + 1) % 4);
    trabaja(p.tablas[1]);
}

// La misma flota, guardada de las tres maneras.
struct Flota {
    std::vector<Fila> todas{FLOTA};
    std::vector<std::uint8_t> estado;
    PorEstado p;

    explicit Flota(std::mt19937& azar) {
        for (auto& tabla : p.tablas) tabla.reserve(FLOTA);
        for (std::uint32_t n = 0; n < FLOTA; ++n) {
            todas[n].nave = n;
            todas[n].estado = std::uint32_t(azar() % 4);
            estado.push_back(std::uint8_t(todas[n].estado));
            auto& tabla = p.tablas[todas[n].estado];
            p.fila.push_back(std::uint32_t(tabla.size()));
            p.estado.push_back(todas[n].estado);
            tabla.push_back(todas[n]);
        }
    }
};
