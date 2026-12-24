// Un complemento. Tira de las partículas hacia la izquierda.
#include PARTICULA

// region: iman
extern "C" void fuerza(Particula* p, int cuantas) {
    for (int i = 0; i < cuantas; ++i) p[i].vx -= 1;
}
// endregion
extern "C" const int mide = sizeof(Particula);
