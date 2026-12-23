#include "puente.hpp"

// region: dentro
struct Mapa::Dentro {
    int casillas = 1000;
    int rios = 48;
#ifdef DOS
    double humedad[4] = {0.1, 0.2, 0.3, 0.4};
#endif
};
Mapa::Mapa() : dentro{std::make_unique<Dentro>()} {}
Mapa::~Mapa() = default;
int Mapa::hierba() const { return dentro->casillas - dentro->rios; }
// endregion
