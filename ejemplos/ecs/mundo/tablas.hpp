// Una tabla por combinación de componentes.
#pragma once
#include <tuple>
#include <vector>

#include "componentes.hpp"

// region: tabla
struct Tabla {
    Mascara tiene;                     // qué componentes, un bit cada uno
    std::vector<std::uint32_t> quien;  // la entidad de cada fila
    std::tuple<std::vector<Posicion>, std::vector<Velocidad>,
               std::vector<Vida>, std::vector<Dibujo>, std::vector<Veneno>>
        columnas;  // las que no tiene se quedan vacías

    template <typename T> std::vector<T>& columna() {
        return std::get<std::vector<T>>(columnas);
    }
};
// endregion

// region: consulta
struct Consulta {
    Mascara pide;
    std::vector<std::uint32_t> encajan;  // las tablas que lo tienen todo
};
// endregion

struct Sitio { std::uint32_t tabla, fila; };

struct Tablas {
    std::vector<Tabla> tablas;
    std::vector<Sitio> sitio;  // dónde está cada entidad
    std::vector<Consulta> consultas;

    Mascara de(std::uint32_t e) const { return tablas[sitio[e].tabla].tiene; }

    // region: buscar
    std::uint32_t tablaDe(Mascara combinacion) {
        for (std::uint32_t i = 0; i < tablas.size(); ++i)
            if (tablas[i].tiene == combinacion) return i;
        const auto nueva = static_cast<std::uint32_t>(tablas.size());
        tablas.push_back({.tiene = combinacion, .quien = {}, .columnas = {}});
        for (Consulta& q : consultas)
            if ((combinacion & q.pide) == q.pide) q.encajan.push_back(nueva);
        return nueva;
    }
    // endregion

    // region: lleva
    template <typename T>
    static void lleva(Tabla& vieja, Tabla& nueva, std::uint32_t fila) {
        if (!(vieja.tiene & BIT<T>)) return;
        auto& columna = vieja.columna<T>();
        if (nueva.tiene & BIT<T>)
            nueva.columna<T>().push_back(copia(columna[fila]));
        if (fila + 1 < columna.size()) columna[fila] = copia(columna.back());
        columna.pop_back();
    }
    // endregion
    // region: muda
    void muda(std::uint32_t e, Mascara combinacion) {
        const std::uint32_t destino = tablaDe(combinacion);
        const auto [origen, fila] = sitio[e];
        Tabla &vieja = tablas[origen], &nueva = tablas[destino];
        lleva<Posicion>(vieja, nueva, fila);
        lleva<Velocidad>(vieja, nueva, fila);
        lleva<Vida>(vieja, nueva, fila);
        lleva<Dibujo>(vieja, nueva, fila);
        lleva<Veneno>(vieja, nueva, fila);
        const std::uint32_t ultima = vieja.quien.back();
        vieja.quien[fila] = ultima;  // la última tapa el hueco
        vieja.quien.pop_back();
        sitio[ultima] = {origen, fila};
        sitio[e] = {destino, static_cast<std::uint32_t>(nueva.quien.size())};
        nueva.quien.push_back(e);
    }
    // endregion
    // region: pon
    template <typename T> void pon(std::uint32_t e, T valor) {
        muda(e, de(e) | BIT<T>);
        tablas[sitio[e].tabla].columna<T>().push_back(valor);
    }
    template <typename T> void quita(std::uint32_t e) {
        muda(e, de(e) & ~BIT<T>);
    }
    // endregion

    // Una entidad nueva empieza en la tabla de las que no tienen nada.
    std::uint32_t crea() {
        const auto e = static_cast<std::uint32_t>(sitio.size());
        const std::uint32_t cual = tablaDe(0);
        auto& quien = tablas[cual].quien;
        sitio.push_back({cual, static_cast<std::uint32_t>(quien.size())});
        quien.push_back(e);
        return e;
    }

    // region: cada
    template <typename... Ts> void cada(const Consulta& q, auto haz) {
        for (const std::uint32_t cual : q.encajan) {
            Tabla& t = tablas[cual];
            for (std::size_t fila = 0; fila < t.quien.size(); ++fila)
                haz(t.quien[fila], t.columna<Ts>()[fila]...);
        }
    }
    // endregion
};
