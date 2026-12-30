#pragma once
#include <vector>

struct Particula {
    double x, v;
};

// region: firmas
Particula* mas_rapida(std::vector<Particula>& todas);
Particula* clonar(const Particula& p);
// endregion

inline Particula* mas_rapida(std::vector<Particula>& todas) {
    Particula* mejor = nullptr;
    for (Particula& p : todas)
        if (mejor == nullptr || p.v > mejor->v) mejor = &p;
    return mejor;
}

inline Particula* clonar(const Particula& p) { return new Particula{p}; }
