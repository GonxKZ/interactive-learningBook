#pragma once
#include <functional>
#include <span>

struct Marca {
    int edad;
    int segundos;
};

// region: objeto
struct Criterio {  // Strategy, con su clase y su función virtual
    virtual ~Criterio() = default;
    virtual bool pasa(const Marca& m) const = 0;
};
struct BajaDe final : Criterio {
    int tope;
    explicit BajaDe(int tope) : tope{tope} {}
    bool pasa(const Marca& m) const override { return m.segundos < tope; }
};
int cuantas(std::span<const Marca> marcas, const Criterio& criterio);
// endregion

// region: funcion
int cuantas(std::span<const Marca> marcas,
            const std::function<bool(const Marca&)>& pasa);

template <class Pasa>
int cuantas_directa(std::span<const Marca> marcas, Pasa pasa) {
    int n = 0;
    for (const Marca& m : marcas) n += pasa(m);
    return n;
}
// endregion
