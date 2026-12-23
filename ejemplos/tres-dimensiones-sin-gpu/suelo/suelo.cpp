#include <algorithm>
#include <array>
#include <iostream>
#include <string>

constexpr int ANCHO = 64, ALTO = 20, CENTRO = 8;

// Lo que ocupa el suelo en una columna: de arriba a abajo, sin contar
// abajo. Si son iguales, ahí no hay suelo.
struct Columna { int arriba, abajo; };
using Suelo = std::array<Columna, ANCHO + 1>;  // la última, vacía

// El hueco que han dejado una pared al fondo, otra que se acerca por la
// derecha y una columna suelta en medio.
Suelo medir() {
    Suelo suelo{};
    for (int x = 0; x < ANCHO; x++) {
        int arriba = x < 40 ? 11 : 11 + (x - 40) / 3;
        if (x >= 20 && x < 28) arriba = 15;
        suelo[x] = {std::min(arriba, ALTO), ALTO};
    }
    return suelo;
}

// region: filas
// En cada columna se cierran las filas que se acaban en ella y se abren
// las que empiezan. `desde` recuerda dónde se abrió cada una.
int a_filas(const Suelo &suelo, const auto &pintar) {
    std::array<int, ALTO> desde{};
    Columna antes{0, 0};
    int tramos = 0;
    auto dentro = [](Columna c, int y) {
        return y >= c.arriba && y < c.abajo;
    };
    for (int x = 0; x <= ANCHO; x++) {
        for (int y = 0; y < ALTO; y++) {
            bool habia = dentro(antes, y), hay = dentro(suelo[x], y);
            if (habia && !hay) { pintar(y, desde[y], x); tramos++; }
            if (!habia && hay) desde[y] = x;
        }
        antes = suelo[x];
    }
    return tramos;
}
// endregion

int main() {
    std::array<std::string, ALTO> pantalla;
    pantalla.fill(std::string(ANCHO, ' '));
    const std::string tonos = "@%#*+=-:.";
    int pixeles = 0;

    // region: distancia
    // Los ojos están a 1,6 metros del suelo, y el plano de la imagen, a
    // 24 letras. Toda la fila `y` está igual de lejos.
    auto pintar = [&](int y, int x0, int x1) {
        double z = 1.6 * 24 / (y + 0.5 - CENTRO);
        char tono = tonos[std::min(int(z / 1.4), 8)];
        for (int x = x0; x < x1; x++) pantalla[y][x] = tono;
        pixeles += x1 - x0;
    };
    // endregion
    int tramos = a_filas(medir(), pintar);

    for (const auto &fila : pantalla) std::cout << fila << "|\n";
    std::cout << pixeles << " píxeles de suelo en " << tramos
              << " tramos\n";
}
