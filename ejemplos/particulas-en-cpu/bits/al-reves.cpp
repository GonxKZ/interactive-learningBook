// P1 con un reparto que no conserva el orden: en cada celda, los sitios se dan del último al primero.
#include "rejilla.hpp"

struct RejillaAlReves : Rejilla {
    using Rejilla::Rejilla;

    // region: al-reves
    template <class Celda>
    void repartir(Celda celda) {
        Rejilla::repartir(celda);
        for (int i = 0; i < std::ssize(sitio); ++i) {
            const int c = celda(i);
            sitio[i] = inicio[c] + inicio[c + 1] - 1 - sitio[i];
        }
    }
    // endregion
};

#define Rejilla RejillaAlReves
#include "p1.cpp"
