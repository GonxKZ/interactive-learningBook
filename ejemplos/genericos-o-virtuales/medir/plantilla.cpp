#include "figuras.hpp"

template <typename F>
double una(std::vector<F> const& figuras) {
    double total = 0;
    for (F const& f : figuras) total += f.area();
    return total;
}

double con_plantilla::sumar(Lista const& figuras) {
    return una(figuras.circulos) + una(figuras.rectangulos) +
           una(figuras.triangulos);
}
