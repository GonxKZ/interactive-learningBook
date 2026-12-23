#include "curvas.hpp"

// region: equivocada
struct Parpadeo : recurrente::Curva<recurrente::Recta> {  // copiada de Recta
    float en(float t) const { return t * 8 - static_cast<int>(t * 8); }
};
// endregion

Parpadeo p;
