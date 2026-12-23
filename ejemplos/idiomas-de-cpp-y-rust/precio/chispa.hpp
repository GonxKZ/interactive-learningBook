#pragma once
#include <memory>

// La misma chispa de tres maneras. La altura se escribe al construirla.

// region: vista
struct ALaVista {  // la función, en la cabecera
    explicit ALaVista(float y) : y{y} {}
    float altura() const { return y; }

private:
    float x = 0, y, vx = 0, vy = 0, le_queda = 2;
};
// endregion

struct EnOtroArchivo {  // los datos a la vista, y la función no
    explicit EnOtroArchivo(float y);
    float altura() const;

private:
    float x = 0, y, vx = 0, vy = 0, le_queda = 2;
};

// region: puntero
struct ConPuntero {  // ni los datos ni la función
    explicit ConPuntero(float y);
    ConPuntero(ConPuntero&&) noexcept;
    ConPuntero& operator=(ConPuntero&&) noexcept;
    ~ConPuntero();
    float altura() const;

private:
    struct Dentro;
    std::unique_ptr<Dentro> d;
};
// endregion
