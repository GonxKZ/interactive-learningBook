// Un fotograma de chispas guardadas como diga el primer argumento. Lo que se
// cuenta es solo lo que pasa dentro de `mide_`.
#include <cstdlib>
#include <print>
#include <string_view>

#include "chispas.hpp"

[[gnu::noinline]] void mide_objetos(std::span<const std::unique_ptr<Chispa>> c) {
    for (const auto& una : c) una->avanza(DT);
}
[[gnu::noinline]] void mide_seguidas(std::span<Chispa> c) {
    for (Chispa& una : c) una.Chispa::avanza(DT);
}
[[gnu::noinline]] void mide_justas(std::span<Justa> c) { avanza(c, DT); }
[[gnu::noinline]] void mide_columnas(Columnas& c) { avanza(c, DT); }

// region: preguntando
struct ConPregunta {
    Justa chispa;
    bool activa;
};
void avanza(std::span<ConPregunta> chispas, float dt) {
    for (ConPregunta& c : chispas)
        if (c.activa) avanza(std::span{&c.chispa, 1}, dt);
}
// endregion
[[gnu::noinline]] void mide_preguntando(std::span<ConPregunta> c) {
    avanza(c, DT);
}

// Entre un fotograma y otro, el resto del juego ocupa la caché.
void pasa_el_resto_del_juego() {
    static std::vector<unsigned char> otras_cosas(std::size_t{1} << 23);
    for (std::size_t i = 0; i < otras_cosas.size(); i += 64) ++otras_cosas[i];
}

int main(int argc, char** argv) {
    if (argc < 4) return 2;
    const std::string_view como = argv[1];
    const auto cuantas = std::size_t(std::atol(argv[2]));
    const std::vector<Nace> nace = nacen(cuantas, std::atoi(argv[3]));
    const auto justa = [](const Nace& n) {
        return Justa{n.x, n.y, n.vx, n.vy, 0};
    };
    if (como == "objetos") {
        std::vector<std::unique_ptr<Chispa>> c;
        for (const Nace& n : nace) c.push_back(std::make_unique<Chispa>(n));
        // Tras un rato de batalla, los punteros ya no van en orden.
        std::ranges::shuffle(c, std::mt19937{7});
        pasa_el_resto_del_juego();
        mide_objetos(c);
    } else if (como == "seguidas") {
        std::vector<Chispa> c{nace.begin(), nace.end()};
        pasa_el_resto_del_juego();
        mide_seguidas(c);
    } else if (como == "justas") {
        std::vector<Justa> c;
        for (const Nace& n : nace) c.push_back(justa(n));
        pasa_el_resto_del_juego();
        mide_justas(c);
    } else if (como == "columnas") {
        Columnas c;
        for (const Nace& n : nace) {
            c.x.push_back(n.x), c.y.push_back(n.y);
            c.vx.push_back(n.vx), c.vy.push_back(n.vy), c.edad.push_back(0);
        }
        pasa_el_resto_del_juego();
        mide_columnas(c);
    } else if (como == "preguntando") {
        std::vector<ConPregunta> c;
        for (const Nace& n : nace) c.push_back({justa(n), n.activa});
        pasa_el_resto_del_juego();
        mide_preguntando(c);
    } else if (como == "delante") {
        Reserva c{std::vector<Justa>(cuantas)};
        for (const Nace& n : nace)
            if (n.activa) c.enciende(justa(n));
        pasa_el_resto_del_juego();
        mide_justas(c.vivas());
    } else {
        return 2;
    }
}
