#pragma once
#include <vector>

enum { VALLE, PUERTO, LAGO, ERMITA, FARO, SIMA, CUANTOS };
inline const char* const NOMBRES[]{"Valle", "Puerto", "Lago", "Ermita", "Faro", "Sima"};
inline const int METROS[]{400, 1000, 600, 700, 500, 200};

// region: tramos
/** Lo que gasta un coche de dos toneladas en cada tramo, en décimas de kWh. Subir cien metros son cinco, y al bajar se recuperan. */
struct Tramo {
    int de, a, roce;
    int gasto() const { return roce + (METROS[a] - METROS[de]) / 20; }
};
inline const std::vector<Tramo> TRAMOS{{SIMA, ERMITA, 7}, {FARO, SIMA, 4},   {ERMITA, FARO, 3},   {LAGO, FARO, 12},
                                       {LAGO, ERMITA, 2}, {PUERTO, LAGO, 9}, {VALLE, LAGO, 24},   {VALLE, PUERTO, 6},
                                       {FARO, VALLE, 8}};
// endregion
