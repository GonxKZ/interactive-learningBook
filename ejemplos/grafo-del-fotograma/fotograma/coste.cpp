// Instrucciones de cada parte del trabajo, con fotogramas de más o menos pases.
#include <valgrind/callgrind.h>

#include <random>
#include <string_view>

#include "grafo.hpp"

// Cada pase lee dos texturas de las ocho últimas y pinta una o dos.
void declara(Grafo& g, int cuantos) {
    std::mt19937 azar{2016};
    std::vector<Handle> ultimas;
    const Handle pantalla = g.trae("pantalla", {1, 1, 4});
    for (int p = 0; p < cuantos; ++p)
        g.pase("pase", [&](Grafo::Obra& obra) {
            const std::size_t hay = std::min<std::size_t>(ultimas.size(), 8);
            for (int i = 0; i < 2 && hay > 0; ++i)
                obra.lee(ultimas[ultimas.size() - 1 - azar() % hay]);
            for (unsigned i = azar() % 2; i < 2; ++i)
                ultimas.push_back(obra.crea("textura", {1920, 1080, 4}));
            if (p + 1 == cuantos) obra.cambia(pantalla);
            return [](Memoria&, Banda) {};
        });
}

int main(int cuantos, char** palabras) {
    if (cuantos < 3) return 64;
    const std::string_view parte = palabras[1];
    Grafo g;
    const auto mide = [&](std::string_view cual, auto haz) {
        if (cual == parte) CALLGRIND_TOGGLE_COLLECT;
        haz();
        if (cual == parte) CALLGRIND_TOGGLE_COLLECT;
    };
    mide("declarar", [&] { declara(g, std::stoi(palabras[2])); });
    mide("quitar", [&] { g.quita_lo_que_sobra(); });
    mide("vidas", [&] { g.apunta_vidas(); });
    mide("repartir", [&] { g.reparte(Orden::por_llegada); });
    mide("barreras", [&] { g.pon_barreras(); });
}
