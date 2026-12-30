#include "suma.hpp"

// region: suma
double suma_de_areas(const Formas& formas) {
    double suma = 0;
    for (const auto& forma : formas) suma += forma->area();
    return suma;
}
// endregion
