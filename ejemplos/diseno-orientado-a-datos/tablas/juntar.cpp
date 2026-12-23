// Las naves que arden y además tienen escudo. Dos tablas y tres maneras de
// juntarlas, con las comparaciones que hace cada una.
#include <algorithm>
#include <cstdint>
#include <print>
#include <random>
#include <span>
#include <vector>

struct Arde { std::uint32_t nave; float queda; };
struct Escudo { std::uint32_t nave; float fuerza; };

long comparaciones = 0;
bool menor(std::uint32_t a, std::uint32_t b) { return ++comparaciones, a < b; }
bool igual(std::uint32_t a, std::uint32_t b) { return ++comparaciones, a == b; }

int todas_con_todas(std::span<const Arde> a, std::span<Escudo> e) {
    int juntas = 0;
    for (const Arde& una : a)
        for (Escudo& otra : e)
            if (igual(una.nave, otra.nave)) otra.fuerza -= 1, ++juntas;
    return juntas;
}

int buscando(std::span<const Arde> a, std::span<Escudo> e) {
    int juntas = 0;
    for (const Arde& una : a) {
        const auto donde =
            std::ranges::lower_bound(e, una.nave, menor, &Escudo::nave);
        if (donde != e.end() && igual(donde->nave, una.nave))
            donde->fuerza -= 1, ++juntas;
    }
    return juntas;
}

// region: a-la-vez
// Las dos tablas van ordenadas por nave, y se recorren a la vez.
int a_la_vez(std::span<const Arde> a, std::span<Escudo> e) {
    int juntas = 0;
    for (std::size_t i = 0, k = 0; i < a.size() && k < e.size();) {
        if (menor(a[i].nave, e[k].nave)) {
            ++i;
        } else if (menor(e[k].nave, a[i].nave)) {
            ++k;
        } else {
            e[k].fuerza -= 1;
            ++i, ++k, ++juntas;
        }
    }
    return juntas;
}
// endregion

int main() {
    std::mt19937 azar{1970};
    for (const unsigned parte : {3U, 60U}) {
        std::vector<Arde> arden;
        std::vector<Escudo> escudos;
        for (std::uint32_t n = 0; n < 10'000; ++n) {
            if (azar() % 100 < parte) arden.push_back({n, 1});
            if (azar() % 100 < 40) escudos.push_back({n, 100});
        }
        std::println("{} arden y {} tienen escudo", arden.size(),
                     escudos.size());
        const auto prueba = [&](const char* como, auto junta) {
            comparaciones = 0;
            const int juntas = junta(arden, escudos);
            std::println("  {:<18}{:>4} juntas{:>10} comparaciones", como,
                         juntas, comparaciones);
        };
        prueba("todas con todas", todas_con_todas);
        prueba("buscando", buscando);
        prueba("a la vez", a_la_vez);
    }
}
