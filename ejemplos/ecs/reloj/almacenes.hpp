// Un almacén por componente: un conjunto disperso con los valores al lado.
#pragma once
#include <algorithm>
#include <tuple>
#include <utility>
#include <vector>

#include "componentes.hpp"

constexpr std::uint32_t NO_ESTA = 0xFFFFFFFF;

// region: almacen
template <typename T>
struct Almacen {
    std::vector<std::uint32_t> lugar;  // disperso: por número de entidad
    std::vector<std::uint32_t> quien;  // denso: sin huecos
    std::vector<T> valor;              // denso: el de `quien` en ese lugar

    bool tiene(std::uint32_t e) const {
        return e < lugar.size() && lugar[e] != NO_ESTA;
    }
    T& de(std::uint32_t e) { return valor[lugar[e]]; }

    void pon(std::uint32_t e, T nuevo) {
        if (e >= lugar.size()) lugar.resize(e + 1, NO_ESTA);
        lugar[e] = static_cast<std::uint32_t>(quien.size());
        quien.push_back(e);
        valor.push_back(nuevo);
    }
    void quita(std::uint32_t e) {
        const std::uint32_t hueco = lugar[e], ultima = quien.back();
        if (ultima != e) valor[hueco] = copia(valor.back());
        quien[hueco] = ultima;
        lugar[ultima] = hueco;
        lugar[e] = NO_ESTA;
        quien.pop_back();
        valor.pop_back();
    }
    // endregion
    // region: cambia
    void cambia(std::uint32_t uno, std::uint32_t otro) {
        if (uno == otro) return;
        std::swap(valor[uno], valor[otro]);
        std::swap(quien[uno], quien[otro]);
        lugar[quien[uno]] = uno;
        lugar[quien[otro]] = otro;
        copiados += 2 * sizeof(T);
    }
    // endregion
};

struct Almacenes {
    std::tuple<Almacen<Posicion>, Almacen<Velocidad>, Almacen<Vida>,
               Almacen<Dibujo>, Almacen<Veneno>>
        todos;
    template <typename T> Almacen<T>& de() {
        return std::get<Almacen<T>>(todos);
    }
};

// region: dos
inline long preguntas = 0;

template <typename A, typename B>
void cada(Almacen<A>& lleva, Almacen<B>& otro, auto haz) {
    for (std::size_t i = lleva.quien.size(); i-- > 0;) {
        const std::uint32_t e = lleva.quien[i];
        ++preguntas;
        if (otro.tiene(e)) haz(e, lleva.valor[i], otro.de(e));
    }
}
// endregion

// region: grupo
template <typename A, typename B>
struct Grupo {
    Almacen<A>& a;
    Almacen<B>& b;
    std::uint32_t cuantos = 0;  // los que tienen los dos van delante

    void entra(std::uint32_t e) {  // cuando recibe el que le faltaba
        a.cambia(a.lugar[e], cuantos);
        b.cambia(b.lugar[e], cuantos);
        ++cuantos;
    }
    void cada(auto haz) {
        for (std::uint32_t i = 0; i < cuantos; ++i)
            haz(a.quien[i], a.valor[i], b.valor[i]);
    }
    // endregion
    // region: sale
    void sale(std::uint32_t e) {  // justo antes de perder uno de los dos
        --cuantos;
        a.cambia(a.lugar[e], cuantos);
        b.cambia(b.lugar[e], cuantos);
    }
    // endregion
};
