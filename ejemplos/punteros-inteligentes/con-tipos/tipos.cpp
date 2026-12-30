#include <cstdio>
#include <memory>
#include <vector>

struct Particula {
    double x, v;
};

// region: funciones
Particula& mas_rapida(std::vector<Particula>& todas) {
    Particula* mejor = &todas.front();
    for (Particula& p : todas)
        if (p.v > mejor->v) mejor = &p;
    return *mejor;
}

std::unique_ptr<Particula> clonar(const Particula& p) { return std::make_unique<Particula>(p); }
// endregion

int main() {
    std::vector<Particula> todas{{0, 1}, {5, 3}};
    // region: usar
    Particula& a = mas_rapida(todas);
    std::unique_ptr<Particula> b = clonar(todas[0]);
    std::printf("%g y %g\n", a.v, b->v);
    // endregion
#ifdef CRUDO
    // region: crudo
    Particula* c = clonar(todas[0]);
    // endregion
#endif
}
