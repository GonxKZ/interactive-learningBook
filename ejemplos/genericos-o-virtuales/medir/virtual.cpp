#include "figuras.hpp"

double con_virtual::sumar(Lista const& figuras) {
    double total = 0;
    for (auto const& f : figuras) total += f->area();
    return total;
}
