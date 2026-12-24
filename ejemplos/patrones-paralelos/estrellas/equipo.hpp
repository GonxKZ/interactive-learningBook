// Un equipo de hilos, y el trozo que le toca a cada uno.
#pragma once
#include <algorithm>
#include <thread>
#include <vector>

// region: tramo
struct Tramo {
    int desde, hasta;
};

Tramo tramo(int cuantas, int yo, int hilos) {
    return {cuantas * yo / hilos, cuantas * (yo + 1) / hilos};
}
// endregion

// region: equipo
template <class Funcion>
void en_equipo(int hilos, Funcion hacer) {
    std::vector<std::jthread> equipo;
    for (int yo = 0; yo < hilos; ++yo)
        equipo.emplace_back(hacer, yo);
}
// endregion
