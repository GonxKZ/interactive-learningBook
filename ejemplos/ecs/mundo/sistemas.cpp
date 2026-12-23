// Cinco sistemas de un fotograma. Cada uno dice qué columnas lee y cuáles
// escribe, y de ahí sale cuáles pueden ir a la vez.
#include <print>
#include <span>
#include <string_view>
#include <thread>
#include <vector>

#include "componentes.hpp"

using std::uint32_t;
constexpr uint32_t CUANTAS = 1000;

struct Mundo {
    std::vector<Posicion> posicion = std::vector<Posicion>(CUANTAS);
    std::vector<Velocidad> velocidad = std::vector<Velocidad>(CUANTAS);
    std::vector<Vida> vida = std::vector<Vida>(CUANTAS, Vida{100});
    std::vector<Veneno> veneno = std::vector<Veneno>(CUANTAS, Veneno{3});
    long dibujado = 0, heridos = 0;
};

void viento(Mundo& m) {
    for (Velocidad& v : m.velocidad) v.x += 0.25f;
}
void avanza(Mundo& m) {
    for (uint32_t i = 0; i < CUANTAS; ++i) {
        m.posicion[i].x += m.velocidad[i].x;
        m.posicion[i].y += m.velocidad[i].y;
    }
}
void enferma(Mundo& m) {
    for (uint32_t i = 0; i < CUANTAS; ++i)
        if (m.veneno[i].turnos > 0) --m.veneno[i].turnos, --m.vida[i].puntos;
}
void dibuja(Mundo& m) {
    for (const Posicion& p : m.posicion) m.dibujado += p.x > 1;
}
void marcador(Mundo& m) {
    for (const Vida& v : m.vida) m.heridos += v.puntos < 99;
}

// region: sistema
struct Sistema {
    const char* nombre;
    Mascara lee, escribe;
    void (*haz)(Mundo&);
};

bool se_estorban(const Sistema& a, const Sistema& b) {
    return (a.escribe & (b.lee | b.escribe)) || (b.escribe & a.lee);
}
// endregion

constexpr Mascara POS = LAS_DE<Posicion>, VEL = LAS_DE<Velocidad>,
                  VID = LAS_DE<Vida>, VEN = LAS_DE<Veneno>;

// region: fotograma
constexpr Sistema DE_VERDAD[] = {
    {"viento", 0, VEL, viento},
    {"avanza", VEL, POS, avanza},
    {"enferma", 0, VEN | VID, enferma},
    {"dibuja", POS, 0, dibuja},
    {"marcador", VID, 0, marcador},
};
// endregion
// El mismo, con un descuido: `enferma` no dice que escribe en la vida.
constexpr Sistema CON_DESCUIDO[] = {
    {"viento", 0, VEL, viento},
    {"avanza", VEL, POS, avanza},
    {"enferma", VID, VEN, enferma},
    {"dibuja", POS, 0, dibuja},
    {"marcador", VID, 0, marcador},
};

using Tandas = std::vector<std::vector<Sistema>>;

// region: tandas
Tandas reparte(std::span<const Sistema> sistemas) {
    Tandas tandas;
    for (const Sistema& s : sistemas) {
        std::size_t cual = 0;  // detrás de la última en que alguien le estorba
        for (std::size_t i = 0; i < tandas.size(); ++i)
            for (const Sistema& otro : tandas[i])
                if (se_estorban(s, otro)) cual = i + 1;
        if (cual == tandas.size()) tandas.emplace_back();
        tandas[cual].push_back(s);
    }
    return tandas;
}

void fotograma(const Tandas& tandas, Mundo& m) {
    for (const auto& tanda : tandas) {
        std::vector<std::jthread> hilos;
        for (const Sistema& s : tanda) hilos.emplace_back(s.haz, std::ref(m));
    }  // al salir se espera a los hilos de esta tanda
}
// endregion

int main(int argc, char** argv) {
    const bool descuido = argc > 1 && std::string_view{argv[1]} == "descuido";
    const Tandas tandas = descuido ? reparte(CON_DESCUIDO) : reparte(DE_VERDAD);
    for (std::size_t i = 0; i < tandas.size(); ++i) {
        std::print("tanda {}:", i + 1);
        for (const Sistema& s : tandas[i]) std::print(" {}", s.nombre);
        std::println("");
    }
    Mundo uno, varios;
    for (int f = 0; f < 20; ++f) {
        for (const Sistema& s : DE_VERDAD) s.haz(uno);
        fotograma(tandas, varios);
    }
    if (!descuido)
        std::println("de uno en uno: {} y {}; con hilos: {} y {}", uno.dibujado,
                     uno.heridos, varios.dibujado, varios.heridos);
}
