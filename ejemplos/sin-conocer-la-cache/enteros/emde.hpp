// Un conjunto de enteros menores que 2^bits. Cada uno se parte en dos
// mitades de bits: en qué grupo está y cuál es dentro del grupo.
#pragma once
#include <map>
#include <memory>
#include <utility>

using Numero = unsigned long;
constexpr Numero NINGUNO = -1;

inline long pasos = 0; // árboles por los que pasa una operación

// region: emde
struct Emde {
    int bits;
    Numero menor = NINGUNO, mayor = NINGUNO; // el menor, solo aquí
    std::unique_ptr<Emde> resumen;           // qué grupos tienen algo
    std::map<Numero, Emde> grupos;           // y esos grupos

    explicit Emde(int bits) : bits(bits) {}
    int bajos() const { return bits / 2; }
    Numero grupo(Numero x) const { return x >> bajos(); }
    Numero dentro(Numero x) const { return x & ((1ul << bajos()) - 1); }

    void mete(Numero x) {
        pasos++;
        if (menor == NINGUNO) {
            menor = mayor = x; // estaba vacío, y no hay que bajar
            return;
        }
        if (x == menor || x == mayor) return;
        if (x < menor) std::swap(x, menor);
        if (x > mayor) mayor = x;
        if (bits == 1) return;
        auto [donde, nuevo] = grupos.try_emplace(grupo(x), bajos());
        if (nuevo) {
            if (!resumen) resumen = std::make_unique<Emde>(bits - bajos());
            resumen->mete(grupo(x));
        }
        donde->second.mete(dentro(x));
    }
    // endregion

    // region: siguiente
    // El menor de los que son mayores que x.
    Numero siguiente(Numero x) const {
        pasos++;
        if (menor != NINGUNO && x < menor) return menor;
        if (mayor == NINGUNO || x >= mayor) return NINGUNO;
        if (bits == 1) return mayor;
        Numero g = grupo(x);
        auto suyo = grupos.find(g);
        if (suyo != grupos.end() && dentro(x) < suyo->second.mayor)
            return g << bajos() | suyo->second.siguiente(dentro(x));
        g = resumen->siguiente(g);
        return g << bajos() | grupos.at(g).menor;
    }
    // endregion
};
