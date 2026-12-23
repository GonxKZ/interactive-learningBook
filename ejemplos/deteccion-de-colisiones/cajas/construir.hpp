#pragma once
#include <limits>
#include <span>

#include "arbol.hpp"

inline float centro(const Caja& c, int eje) {
    if (eje == 0) return (c.desde.x + c.hasta.x) / 2;
    if (eje == 1) return (c.desde.y + c.hasta.y) / 2;
    return (c.desde.z + c.hasta.z) / 2;
}

inline int unirNodos(Arbol& a, int i, int j) {
    const int p = a.nuevo(
        {unir(a.en(i).caja, a.en(j).caja), nadie, nadie, i, j, false});
    a.en(i).padre = a.en(j).padre = p;
    return p;
}

// region: abajo
// De abajo arriba. Se juntan los dos que hacen la caja más pequeña.
inline Arbol juntando(const std::vector<Caja>& cajas, long& cuentas) {
    Arbol a;
    std::vector<int> sueltos;
    for (std::size_t i = 0; i < cajas.size(); ++i)
        sueltos.push_back(a.nuevo(
            {cajas[i], static_cast<int>(i), nadie, nadie, nadie, true}));
    while (sueltos.size() > 1) {
        std::size_t mi = 0, mj = 1;
        float menor = std::numeric_limits<float>::infinity();
        for (std::size_t i = 0; i < sueltos.size(); ++i)
            for (std::size_t j = i + 1; j < sueltos.size(); ++j) {
                ++cuentas;
                const float s = area(
                    unir(a.en(sueltos[i]).caja, a.en(sueltos[j]).caja));
                if (s < menor) menor = s, mi = i, mj = j;
            }
        sueltos[mi] = unirNodos(a, sueltos[mi], sueltos[mj]);
        sueltos[mj] = sueltos.back();
        sueltos.pop_back();
    }
    a.raiz = sueltos.front();
    return a;
}
// endregion

// region: arriba
// De arriba abajo. Se parte cada grupo en dos hasta que queda una cosa.
inline int partir(Arbol& a, const std::vector<Caja>& cajas, std::span<int> quien,
                  bool porArea, long& cuentas) {
    if (quien.size() == 1) {
        const std::size_t i = static_cast<std::size_t>(quien[0]);
        return a.nuevo({cajas[i], quien[0], nadie, nadie, nadie, true});
    }
    const auto caja = [&](int i) { return cajas[static_cast<std::size_t>(i)]; };
    std::size_t corte = quien.size() / 2;
    int eje = 0;
    const auto ordenar = [&](int e) {
        std::ranges::sort(quien, {}, [&, e](int i) { return centro(caja(i), e); });
    };
    if (porArea) {
        // Se prueban todos los cortes en los tres ejes.
        float menor = std::numeric_limits<float>::infinity();
        std::vector<float> izquierda(quien.size());
        for (int e = 0; e < 3; ++e) {
            ordenar(e);
            Caja c = caja(quien[0]);
            for (std::size_t k = 1; k < quien.size(); ++k) {
                izquierda[k] = area(c) * static_cast<float>(k);
                c = unir(c, caja(quien[k]));
            }
            c = caja(quien.back());
            for (std::size_t k = quien.size() - 1; k > 0; --k) {
                ++cuentas;
                const float s = izquierda[k] +
                                area(c) * static_cast<float>(quien.size() - k);
                if (s < menor) menor = s, eje = e, corte = k;
                c = unir(c, caja(quien[k - 1]));
            }
        }
    } else {
        // La mitad de las cosas a cada lado, por el eje más largo.
        Caja c = caja(quien[0]);
        for (const int i : quien) c = unir(c, caja(i));
        const float x = c.hasta.x - c.desde.x, y = c.hasta.y - c.desde.y;
        const float z = c.hasta.z - c.desde.z;
        eje = x >= y && x >= z ? 0 : y >= z ? 1 : 2;
        cuentas += static_cast<long>(quien.size());
    }
    ordenar(eje);
    const int i = partir(a, cajas, quien.first(corte), porArea, cuentas);
    const int j = partir(a, cajas, quien.subspan(corte), porArea, cuentas);
    return unirNodos(a, i, j);
}
// endregion
