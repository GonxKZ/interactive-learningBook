// Una columna de discos de un metro, uno encima de otro. Solo se mueven en vertical.
#pragma once
#include <algorithm>
#include <vector>

constexpr double G = 9.8;
constexpr double H = 1.0 / 60;
constexpr double ROCE = 0.001;  // a menos de un milímetro, se tocan

// region: disco
struct Disco {
    double y;     // altura del centro, en metros
    double v;     // velocidad hacia arriba, en m/s
    double w;     // 1 / masa
    double suma;  // lo que ha empujado el contacto de debajo en este paso
};
// endregion

// region: tocan
// Lo que hay entre un disco y lo que tiene debajo. Negativo si se han metido uno en otro.
inline double hueco(const std::vector<Disco>& pila, int i) {
    return i == 0 ? pila[0].y - 0.5 : pila[i].y - pila[i - 1].y - 1;
}

inline bool tocan(const std::vector<Disco>& pila, int i) {
    return hueco(pila, i) <= ROCE;
}
// endregion

// region: aplicar
// Empuja el disco i hacia arriba, y lo que tiene debajo hacia abajo.
inline void aplicar(std::vector<Disco>& pila, int i, double impulso) {
    pila[i].v += impulso * pila[i].w;
    if (i > 0) pila[i - 1].v -= impulso * pila[i - 1].w;
}
// endregion

// region: resolver
// Da con el impulso que deja a cero la velocidad con la que se acercan.
inline void resolver(std::vector<Disco>& pila, int i) {
    Disco& d = pila[i];
    double se_alejan = d.v - (i > 0 ? pila[i - 1].v : 0);
    double w = d.w + (i > 0 ? pila[i - 1].w : 0);

    double antes = d.suma;
    d.suma = std::max(antes - se_alejan / w, 0.0);
    aplicar(pila, i, d.suma - antes);
}
// endregion

// region: paso
inline void paso(std::vector<Disco>& pila, int vueltas) {
    for (Disco& d : pila) {
        d.v -= G * H;
        d.suma = 0;
    }
    for (int k = 0; k < vueltas; ++k)
        for (int i = 0; i < std::ssize(pila); ++i)
            if (tocan(pila, i)) resolver(pila, i);
    for (Disco& d : pila) d.y += d.v * H;
}
// endregion

inline std::vector<Disco> apilar(int cuantos, double masa = 1) {
    std::vector<Disco> pila;
    for (int i = 0; i < cuantos; ++i) pila.push_back({i + 0.5, 0, 1 / masa, 0});
    return pila;
}
