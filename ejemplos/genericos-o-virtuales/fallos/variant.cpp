#include "figuras.hpp"

double con_variant::sumar(Lista const& figuras) {
    double total = 0;
    for (Figura const& f : figuras)
        total += std::visit([](auto const& x) { return x.area(); }, f);
    return total;
}
