#pragma once
#include <cstddef>
#include <memory>
#include <utility>
#include <vector>

struct Punto { double x, y; };
struct Pared { Punto a, b; int id; };

// region: lado
// Positivo si q está delante de la pared, negativo si está detrás y 0
// si está en su misma recta.
inline double lado(const Pared &p, Punto q) {
    return (p.b.x - p.a.x) * (q.y - p.a.y)
         - (p.b.y - p.a.y) * (q.x - p.a.x);
}
// endregion

struct Nodo {
    Pared pared;
    std::unique_ptr<Nodo> delante, detras;
};

// region: repartir
// Manda p a su lado de la recta de corte. Si la cruza, la parte en dos.
inline void repartir(const Pared &corte, const Pared &p,
                     std::vector<Pared> &delante,
                     std::vector<Pared> &detras) {
    constexpr double NADA = 1e-9;
    double a = lado(corte, p.a), b = lado(corte, p.b);
    if (a >= -NADA && b >= -NADA) { delante.push_back(p); return; }
    if (a <= NADA && b <= NADA) { detras.push_back(p); return; }
    double t = a / (a - b);
    Punto m{p.a.x + t * (p.b.x - p.a.x), p.a.y + t * (p.b.y - p.a.y)};
    (a > 0 ? delante : detras).push_back({p.a, m, p.id});
    (b > 0 ? delante : detras).push_back({m, p.b, p.id});
}
// endregion

// region: construir
// `elegir` dice cuál de las paredes corta el espacio en dos.
std::unique_ptr<Nodo> construir(const std::vector<Pared> &paredes,
                                const auto &elegir) {
    if (paredes.empty()) return nullptr;
    std::size_t cual = elegir(paredes);
    std::vector<Pared> delante, detras;
    for (std::size_t i = 0; i < paredes.size(); i++)
        if (i != cual)
            repartir(paredes[cual], paredes[i], delante, detras);
    return std::make_unique<Nodo>(paredes[cual],
                                  construir(delante, elegir),
                                  construir(detras, elegir));
}
// endregion

// region: recorrer
// Visita las paredes de la más cercana al ojo a la más lejana.
void recorrer(const Nodo *n, Punto ojo, const auto &visitar) {
    if (n == nullptr) return;
    bool de_cara = lado(n->pared, ojo) > 0;
    recorrer((de_cara ? n->delante : n->detras).get(), ojo, visitar);
    visitar(n->pared);
    recorrer((de_cara ? n->detras : n->delante).get(), ojo, visitar);
}
// endregion
