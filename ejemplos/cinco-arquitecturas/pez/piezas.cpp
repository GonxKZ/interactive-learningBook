#include <cstdint>
#include <map>
#include <print>
#include <string>

// region: columnas
using Entidad = std::uint32_t;  // un número, y nada más

struct Posicion { float x; };
struct Velocidad { float x; };
struct Solido { float radio; };
struct Dibujo { char letra; };
struct Mando { int tecla; };

struct Pecera {
    std::map<Entidad, Posicion> posicion;
    std::map<Entidad, Velocidad> velocidad;
    std::map<Entidad, Solido> solido;
    std::map<Entidad, Dibujo> dibujo;
    std::map<Entidad, Mando> mando;
};
// endregion

// region: sistemas
void obedece(Pecera& p) {
    for (const auto& [e, mando] : p.mando) p.velocidad.at(e).x += float(mando.tecla);
}
void mueve(Pecera& p) {
    for (const auto& [e, v] : p.velocidad) p.posicion.at(e).x += v.x;
}
void choca(Pecera& p, float lado) {
    for (const auto& [e, s] : p.solido)
        if (float& x = p.posicion.at(e).x; x + s.radio > lado) {
            x = lado - s.radio;
            if (const auto v = p.velocidad.find(e); v != p.velocidad.end())
                v->second.x = -v->second.x / 2;
        }
}
std::string dibuja(const Pecera& p) {
    std::string agua(24, '.');
    for (const auto& [e, d] : p.dibujo) agua[std::size_t(p.posicion.at(e).x)] = d.letra;
    return agua;
}
// endregion

int main() {
    Pecera p;
    // region: cosas
    constexpr Entidad PEZ = 0, BURBUJA = 1, ANCLA = 2, CORRIENTE = 3;
    p.posicion = {{PEZ, {2}}, {BURBUJA, {8}}, {ANCLA, {20}}, {CORRIENTE, {5}}};
    p.velocidad = {{PEZ, {0}}, {BURBUJA, {1}}, {CORRIENTE, {1}}};
    p.solido = {{PEZ, {1}}, {ANCLA, {2}}};
    p.dibujo = {{PEZ, {'>'}}, {BURBUJA, {'o'}}, {ANCLA, {'J'}}};
    p.mando = {{PEZ, {1}}};
    // endregion
    const auto fotograma = [&] { obedece(p), mueve(p), choca(p, 23); };
    for (int f = 0; f < 4; ++f) {
        std::println("{}", dibuja(p));
        fotograma();
    }
    // region: en-marcha
    p.mando.erase(PEZ);  // el pez se duerme y se deja llevar
    p.mando[ANCLA] = {-1}, p.velocidad[ANCLA] = {0};  // y ahora se lleva el ancla
    // endregion
    std::println("");
    for (int f = 0; f < 4; ++f) {
        std::println("{}", dibuja(p));
        fotograma();
    }
    std::println("\npasan por mover {}, por chocar {} y por dibujar {} de {}", p.velocidad.size(),
                 p.solido.size(), p.dibujo.size(), p.posicion.size());
}
