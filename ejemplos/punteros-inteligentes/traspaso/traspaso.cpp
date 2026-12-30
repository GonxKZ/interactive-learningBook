#include <cstdio>
#include <memory>
#include <utility>
#include <vector>

struct Particula {
    double x, v;
};

// region: guardar
using Dueno = std::unique_ptr<Particula>;

void guardar(std::vector<Dueno>& mundo, Dueno p) { mundo.push_back(std::move(p)); }
// endregion

int main() {
    std::vector<Dueno> mundo;
    // region: usar
    auto p = std::make_unique<Particula>(0.0, 2.0);
#ifdef COPIAR
    guardar(mundo, p);
#else
    guardar(mundo, std::move(p));
#endif
    std::printf("p %s, y el mundo tiene %zu\n", p ? "sigue teniéndola" : "ya no tiene nada", mundo.size());
    // endregion
}
