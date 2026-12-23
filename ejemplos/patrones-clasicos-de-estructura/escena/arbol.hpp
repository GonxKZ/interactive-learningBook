// Una escena como árbol de objetos. Cada pieza está respecto a su grupo.
#pragma once
#include <memory>
#include <vector>

// region: nodo
struct Nodo {
    Nodo(int a, int b) : x{a}, y{b} {}
    virtual ~Nodo() = default;
    // Suma algo que depende de dónde cae cada dibujo en la pantalla.
    virtual long coloca(int desde_x, int desde_y) const = 0;
    int x, y;
};

struct Dibujo : Nodo {
    using Nodo::Nodo;
    long coloca(int desde_x, int desde_y) const override {
        return 3L * (desde_x + x) + (desde_y + y);
    }
};

struct Grupo : Nodo {
    using Nodo::Nodo;
    long coloca(int desde_x, int desde_y) const override {
        long suma = 0;
        for (const auto& hijo : hijos)
            suma += hijo->coloca(desde_x + x, desde_y + y);
        return suma;
    }
    std::vector<std::unique_ptr<Nodo>> hijos;
};
// endregion
