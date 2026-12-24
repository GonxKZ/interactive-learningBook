#pragma once
#include <string>

// La aplicación. No sabe si la maneja una persona, una prueba o un programa.
// region: puertos
struct Pantalla {  // por aquí sale
    virtual void pinta(int x, int y) = 0;
    virtual ~Pantalla() = default;
};

class Partida {
public:
    explicit Partida(Pantalla& p) : pantalla(p) {}
    void mueve(int dx, int dy) {  // y por aquí entra
        x = dentro(x + dx), y = dentro(y + dy);
        pantalla.pinta(x, y);
    }

private:
    static int dentro(int v) { return v < 0 ? 0 : v > 9 ? 9 : v; }
    Pantalla& pantalla;
    int x = 0, y = 0;
};
// endregion
