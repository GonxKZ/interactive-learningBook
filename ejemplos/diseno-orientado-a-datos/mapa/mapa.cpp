// Un bosque de 256 por 256 casillas en el que se propaga el fuego. Primero
// con un objeto por casilla y luego con un byte por casilla.
#include <array>
#include <cstdint>
#include <memory>
#include <print>
#include <random>
#include <span>
#include <string>
#include <string_view>
#include <vector>

constexpr int LADO = 256, CASILLAS = LADO * LADO;
enum class Suelo : std::uint8_t { hierba, agua, arde, ceniza };

// region: objetos
class Casilla {
public:
    Casilla(int x, int y, Suelo suelo) : x_{x}, y_{y}, suelo_{suelo} {}
    virtual ~Casilla() = default;
    void junta(std::size_t lado, Casilla* otra) { vecinas_[lado] = otra; }
    Suelo suelo() const { return suelo_; }

    void mira() {
        luego_ = suelo_ == Suelo::arde ? Suelo::ceniza : suelo_;
        if (suelo_ != Suelo::hierba) return;
        for (const Casilla* una : vecinas_)
            if (una && una->suelo_ == Suelo::arde) luego_ = Suelo::arde;
    }
    void cambia() { suelo_ = luego_; }

private:
    int x_, y_;
    std::string nombre_ = "casilla";
    std::array<Casilla*, 4> vecinas_{};
    Suelo suelo_, luego_ = Suelo::hierba;
};
// endregion

// region: bytes
// Con una tira de agua por cada lado, nadie tiene que preguntar si está
// en el borde.
constexpr int ANCHO = LADO + 2;

void propaga(std::span<const Suelo> antes, std::span<Suelo> luego) {
    for (int y = 1; y <= LADO; ++y)
        for (int i = y * ANCHO + 1; i <= y * ANCHO + LADO; ++i) {
            const auto arde = [&](int donde) {
                return antes[std::size_t(donde)] == Suelo::arde;
            };
            const Suelo aqui = antes[std::size_t(i)];
            const bool cerca = arde(i - 1) | arde(i + 1) |
                               arde(i - ANCHO) | arde(i + ANCHO);
            luego[std::size_t(i)] =
                aqui == Suelo::arde ? Suelo::ceniza
                : aqui == Suelo::hierba && cerca ? Suelo::arde : aqui;
        }
}
// endregion

using Mundo = std::vector<Suelo>;  // sin borde

Mundo bosque() {
    std::mt19937 azar{256};
    Mundo m(CASILLAS);
    for (Suelo& s : m) s = azar() % 100 < 35 ? Suelo::agua : Suelo::hierba;
    m[CASILLAS / 2 + LADO / 2] = Suelo::arde;
    return m;
}

// Entre un paso del fuego y otro, el resto del juego ocupa la caché.
void pasa_el_resto_del_juego() {
    static std::vector<unsigned char> otras_cosas(std::size_t{1} << 23);
    for (std::size_t i = 0; i < otras_cosas.size(); i += 64) ++otras_cosas[i];
}

[[gnu::noinline]]
void mide_objetos(std::span<const std::unique_ptr<Casilla>> todas) {
    for (const auto& una : todas) una->mira();
    for (const auto& una : todas) una->cambia();
}
[[gnu::noinline]] void mide_bytes(Mundo& antes, Mundo& luego) {
    propaga(antes, luego);
    std::swap(antes, luego);
}

Mundo con_objetos(const Mundo& m, int pasos) {
    std::vector<std::unique_ptr<Casilla>> c;
    for (int i = 0; i < CASILLAS; ++i)
        c.push_back(std::make_unique<Casilla>(i % LADO, i / LADO,
                                              m[std::size_t(i)]));
    for (int i = 0; i < CASILLAS; ++i) {
        const auto junta = [&](std::size_t lado, int otra, bool hay) {
            if (hay) c[std::size_t(i)]->junta(lado, c[std::size_t(otra)].get());
        };
        junta(0, i - 1, i % LADO > 0);
        junta(1, i + 1, i % LADO < LADO - 1);
        junta(2, i - LADO, i >= LADO);
        junta(3, i + LADO, i < CASILLAS - LADO);
    }
    for (int p = 0; p < pasos; ++p) {
        pasa_el_resto_del_juego();
        mide_objetos(c);
    }
    Mundo r;
    for (const auto& una : c) r.push_back(una->suelo());
    return r;
}

Mundo con_bytes(const Mundo& m, int pasos) {
    Mundo antes(ANCHO * ANCHO, Suelo::agua);
    const auto donde = [](int i) {
        return std::size_t((i / LADO + 1) * ANCHO + i % LADO + 1);
    };
    for (int i = 0; i < CASILLAS; ++i) antes[donde(i)] = m[std::size_t(i)];
    Mundo luego = antes;
    for (int p = 0; p < pasos; ++p) {
        pasa_el_resto_del_juego();
        mide_bytes(antes, luego);
    }
    Mundo r;
    for (int i = 0; i < CASILLAS; ++i) r.push_back(antes[donde(i)]);
    return r;
}

int main(int argc, char** argv) {
    const std::string_view como = argc > 1 ? argv[1] : "";
    const int pasos = argc > 2 ? std::stoi(argv[2]) : 300;
    const Mundo m = bosque();
    if (como == "objetos") return con_objetos(m, pasos).size() != CASILLAS;
    if (como == "bytes") return con_bytes(m, pasos).size() != CASILLAS;
    const Mundo a = con_objetos(m, pasos), b = con_bytes(m, pasos);
    int ceniza = 0, distintas = 0;
    for (std::size_t i = 0; i < a.size(); ++i) {
        ceniza += a[i] == Suelo::ceniza;
        distintas += a[i] != b[i];
    }
    std::println("quemadas tras {} pasos: {} de {}", pasos, ceniza, CASILLAS);
    std::println("casillas distintas: {}", distintas);
    std::println("un objeto {} bytes, todos {} KiB, y los punteros {} KiB",
                 sizeof(Casilla), sizeof(Casilla) * CASILLAS / 1024,
                 sizeof(void*) * CASILLAS / 1024);
    std::println("los dos mapas de bytes, {} KiB", 2 * ANCHO * ANCHO / 1024);
}
