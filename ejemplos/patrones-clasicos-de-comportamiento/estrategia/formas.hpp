// Cinco maneras de decirle a una fila de píxeles cómo se mezcla.
#pragma once
#include <cstdint>
#include <functional>
#include <span>

using Canal = std::uint8_t;  // un color de un píxel, de 0 a 255
using Fondo = std::span<Canal>;
using Tinta = std::span<const Canal>;

// region: virtual
struct Mezcla {
    virtual ~Mezcla() = default;
    virtual Canal con(Canal fondo, Canal tinta) const = 0;
};

struct Multiplicar : Mezcla {
    Canal con(Canal fondo, Canal tinta) const override {
        return fondo * tinta / 255;
    }
};

struct Opacidad : Mezcla {
    explicit Opacidad(int c) : cuanta{c} {}
    Canal con(Canal fondo, Canal tinta) const override {
        return (fondo * (255 - cuanta) + tinta * cuanta) / 255;
    }
    int cuanta;  // de 0, transparente, a 255
};
// endregion

// region: por-filas
struct MezclaDeFila {
    virtual ~MezclaDeFila() = default;
    virtual void fila(Fondo fondo, Tinta tinta) const = 0;
};

struct MultiplicarFila : MezclaDeFila {
    void fila(Fondo fondo, Tinta tinta) const override {
        for (std::size_t i = 0; i < fondo.size(); ++i)
            fondo[i] = fondo[i] * tinta[i] / 255;
    }
};
// endregion

// region: puntero
using Funcion = Canal (*)(Canal fondo, Canal tinta);
// endregion

// region: enum
enum class Modo : std::uint8_t { multiplicar, sumar, restar };
// endregion

void fila_virtual(Fondo fondo, Tinta tinta, const Mezcla& mezcla);
void fila_puntero(Fondo fondo, Tinta tinta, Funcion mezcla);
void fila_function(Fondo fondo, Tinta tinta,
                   const std::function<Canal(Canal, Canal)>& mezcla);
void fila_enum(Fondo fondo, Tinta tinta, Modo modo);

// region: plantilla
template <class F>
void fila(Fondo fondo, Tinta tinta, F mezcla) {
    for (std::size_t i = 0; i < fondo.size(); ++i)
        fondo[i] = mezcla(fondo[i], tinta[i]);
}
// endregion
