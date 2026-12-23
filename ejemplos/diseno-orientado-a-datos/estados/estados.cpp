// Diez mil naves. Unas pocas arden, y son de cuatro clases. Cada cosa, con
// preguntas y con tablas.
#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <memory>
#include <print>
#include <random>
#include <span>
#include <string_view>
#include <vector>

#include "mudar.hpp"

constexpr std::size_t NAVES = 10'000;
constexpr float DANO = 8;

// Entre un fotograma y otro, el resto del juego ocupa la caché.
void pasa_el_resto_del_juego() {
    static std::vector<unsigned char> otras_cosas(std::size_t{1} << 23);
    for (std::size_t i = 0; i < otras_cosas.size(); i += 64) ++otras_cosas[i];
}

// ---- Las que arden

struct alignas(64) Nave {
    float x = 0, y = 0, vx = 0, vy = 0, giro = 0, vida = 100, queda = 0;
    bool arde = false;
};

// region: pregunta
void quema(std::span<Nave> naves, float dt) {
    for (Nave& n : naves)
        if (n.arde) {
            n.vida -= DANO * dt;
            n.queda -= dt;
            if (n.queda <= 0) n.arde = false;
        }
}
// endregion

// region: tabla
struct Arde {
    std::uint32_t nave;
    float queda;
};

void quema(std::vector<Arde>& arden, std::span<float> vida, float dt) {
    for (std::size_t i = 0; i < arden.size();) {
        vida[arden[i].nave] -= DANO * dt;
        arden[i].queda -= dt;
        if (arden[i].queda > 0) {
            ++i;
        } else {
            arden[i] = arden.back();
            arden.pop_back();
        }
    }
}
// endregion

// Lo mismo que la pregunta, con cada campo en su columna.
void quema(std::span<bool> arde, std::span<float> vida, std::span<float> queda,
           float dt) {
    for (std::size_t i = 0; i < arde.size(); ++i)
        if (arde[i]) {
            vida[i] -= DANO * dt;
            queda[i] -= dt;
            if (queda[i] <= 0) arde[i] = false;
        }
}

[[gnu::noinline]] void mide_pregunta(std::span<Nave> n) { quema(n, DT); }
[[gnu::noinline]] void mide_tabla(std::vector<Arde>& a, std::span<float> v) {
    quema(a, v, DT);
}
[[gnu::noinline]] void mide_columna(std::span<bool> a, std::span<float> v,
                                    std::span<float> q) {
    quema(a, v, q, DT);
}

// La vida que queda en total, para comprobar que las tres hacen lo mismo.
double arden(std::string_view como, int fotogramas) {
    std::mt19937 azar{300};
    std::vector<Nave> naves(NAVES);
    std::vector<Arde> tabla;
    std::vector<float> vida(NAVES, 100), queda(NAVES);
    const auto arde = std::make_unique<bool[]>(NAVES);
    for (std::uint32_t i = 0; i < NAVES; ++i)
        if (azar() % 100 < 3) {
            const float cuanto = float(1 + azar() % 256) / 64;
            naves[i].arde = arde[i] = true;
            naves[i].queda = queda[i] = cuanto;
            tabla.push_back({i, cuanto});
        }
    double suma = 0;
    for (int f = 0; f < fotogramas; ++f) {
        pasa_el_resto_del_juego();
        if (como == "pregunta") mide_pregunta(naves);
        if (como == "columna") mide_columna({arde.get(), NAVES}, vida, queda);
        if (como == "tabla") mide_tabla(tabla, vida);
    }
    for (std::size_t i = 0; i < NAVES; ++i)
        suma += double(como == "pregunta" ? naves[i].vida : vida[i]);
    return suma;
}

// ---- Las que cambian de estado

void cambian(std::string_view como, std::size_t cuantas) {
    std::mt19937 azar{4};
    Flota flota{azar};
    std::vector<std::uint32_t> mudan(cuantas);
    for (int f = 0; f < 4; ++f) {
        for (std::uint32_t& n : mudan) n = std::uint32_t(azar() % FLOTA);
        pasa_el_resto_del_juego();
        if (como == "dentro") mide_dentro(flota.todas, mudan);
        if (como == "aparte") mide_aparte(flota.todas, flota.estado, mudan);
        if (como == "tablas") mide_tablas(flota.p, mudan);
    }
}

// ---- Las clases

// region: clases
struct Cosa {
    float x = 0, v = 1, energia = 8;
    virtual ~Cosa() = default;
    virtual void piensa(float dt) = 0;
};
struct Caza final : Cosa {
    void piensa(float dt) override { v += dt, x += v * dt; }
};
struct Dron final : Cosa {
    void piensa(float dt) override { x += v * dt, energia -= dt; }
};
struct Mina final : Cosa {
    void piensa(float dt) override { energia -= x > 0 ? dt : 0; }
};
struct Carguero final : Cosa {
    void piensa(float dt) override { x += v * dt * 0.25F; }
};
// endregion

using Mezcladas = std::vector<std::unique_ptr<Cosa>>;

// region: por-clase
struct PorClase {
    std::vector<Caza> cazas;
    std::vector<Dron> drones;
    std::vector<Mina> minas;
    std::vector<Carguero> cargueros;

    void piensan(float dt) {
        for (Caza& c : cazas) c.piensa(dt);
        for (Dron& d : drones) d.piensa(dt);
        for (Mina& m : minas) m.piensa(dt);
        for (Carguero& c : cargueros) c.piensa(dt);
    }
};
// endregion
[[gnu::noinline]] void mide_virtuales(const Mezcladas& todas) {
    for (const auto& una : todas) una->piensa(DT);
}
[[gnu::noinline]] void mide_por_clase(PorClase& p) { p.piensan(DT); }

void clases(std::string_view como) {
    std::mt19937 azar{9};
    Mezcladas todas;
    PorClase p;
    for (std::size_t i = 0; i < NAVES; ++i) switch (azar() % 4) {
            case 0:
                todas.push_back(std::make_unique<Caza>());
                p.cazas.emplace_back();
                break;
            case 1:
                todas.push_back(std::make_unique<Dron>());
                p.drones.emplace_back();
                break;
            case 2:
                todas.push_back(std::make_unique<Mina>());
                p.minas.emplace_back();
                break;
            default:
                todas.push_back(std::make_unique<Carguero>());
                p.cargueros.emplace_back();
        }
    pasa_el_resto_del_juego();
    if (como == "virtuales") mide_virtuales(todas);
    if (como == "por_clase") mide_por_clase(p);
}

int main(int argc, char** argv) {
    if (argc < 2) return 2;
    const std::string_view como = argv[1];
    if (como == "igual") {
        for (const char* una : {"pregunta", "columna", "tabla"})
            std::println("{:<10}{:.4f}", una, arden(una, 128));
        return 0;
    }
    if (argc > 2) cambian(como, std::size_t(std::atol(argv[2])));
    arden(como, 1);
    clases(como);
}
