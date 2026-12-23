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

constexpr std::size_t NAVES = 10'000;
constexpr float DT = 1.0F / 64, DANO = 8;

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

struct alignas(64) Fila {
    std::uint32_t nave = 0, estado = 0;
    std::array<float, 14> resto{};
};

// Se hace algo con las que están en el estado 1.
void trabaja(std::span<Fila> filas) {
    for (Fila& f : filas) f.resto[0] += f.resto[1] * DT;
}
[[gnu::noinline]] void mide_etiqueta(std::span<Fila> todas,
                                     std::span<const std::uint32_t> mudan) {
    for (const std::uint32_t n : mudan)
        todas[n].estado = (todas[n].estado + 1) % 4;
    for (Fila& f : todas)
        if (f.estado == 1) trabaja({&f, 1});
}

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
[[gnu::noinline]] void mide_mudanza(PorEstado& p,
                                    std::span<const std::uint32_t> mudan) {
    for (const std::uint32_t n : mudan) p.muda(n, (p.estado[n] + 1) % 4);
    trabaja(p.tablas[1]);
}

// Aquí son cien mil, para que no quepan en la caché.
void cambian(std::string_view como, std::size_t cuantas) {
    constexpr std::size_t FLOTA = 10 * NAVES;
    std::mt19937 azar{4};
    std::vector<Fila> todas(FLOTA);
    PorEstado p;
    for (auto& tabla : p.tablas) tabla.reserve(FLOTA);
    for (std::uint32_t n = 0; n < FLOTA; ++n) {
        todas[n].nave = n;
        todas[n].estado = std::uint32_t(azar() % 4);
        auto& tabla = p.tablas[todas[n].estado];
        p.fila.push_back(std::uint32_t(tabla.size()));
        p.estado.push_back(todas[n].estado);
        tabla.push_back(todas[n]);
    }
    std::vector<std::uint32_t> mudan(cuantas);
    for (int f = 0; f < 4; ++f) {
        for (std::uint32_t& n : mudan) n = std::uint32_t(azar() % FLOTA);
        pasa_el_resto_del_juego();
        if (como == "etiqueta") mide_etiqueta(todas, mudan);
        if (como == "mudanza") mide_mudanza(p, mudan);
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
