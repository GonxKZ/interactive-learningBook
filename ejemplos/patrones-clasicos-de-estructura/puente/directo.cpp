#ifdef DOS
#include "directo-2.hpp"
Mapa::Mapa() : casillas{1000}, rios{48}, humedad{0.1, 0.2, 0.3, 0.4} {}
int Mapa::hierba() const { return casillas - rios - (humedad[0] > 1); }
#else
#include "directo-1.hpp"
Mapa::Mapa() : casillas{1000}, rios{48} {}
int Mapa::hierba() const { return casillas - rios; }
#endif
