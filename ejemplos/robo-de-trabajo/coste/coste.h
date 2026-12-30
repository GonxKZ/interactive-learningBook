#pragma once
#include <algorithm>

// region: componer
struct Coste {
    double trabajo;
    double profundidad;
};

// Primero uno y después el otro: se suman los dos números.
inline Coste en_serie(Coste a, Coste b) {
    return {a.trabajo + b.trabajo, a.profundidad + b.profundidad};
}

// Los dos a la vez: el trabajo se suma y se espera al más largo.
inline Coste a_la_vez(Coste a, Coste b) {
    return {a.trabajo + b.trabajo, std::max(a.profundidad, b.profundidad)};
}
// endregion
