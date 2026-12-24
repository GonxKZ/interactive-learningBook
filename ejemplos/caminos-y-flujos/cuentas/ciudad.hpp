#pragma once
#include <cstdint>
#include <cstdlib>
#include <functional>
#include <limits>
#include <queue>
#include <random>
#include <utility>
#include <vector>

using Esquina = std::uint32_t;
constexpr std::uint32_t NUNCA = std::numeric_limits<std::uint32_t>::max();

/** Una ciudad cuadriculada. Cada calle tarda en recorrerse entre `minimo` y `maximo` segundos, igual a la ida que a la vuelta. */
struct Ciudad {
    std::uint32_t filas, columnas, minimo;
    std::vector<std::uint32_t> derecha, abajo;

    Ciudad(std::uint32_t f, std::uint32_t c, std::uint32_t menos, std::uint32_t mas, std::uint32_t semilla)
        : filas(f), columnas(c), minimo(menos), derecha(std::size_t{f} * c), abajo(derecha.size()) {
        std::mt19937 azar(semilla);
        for (std::uint32_t& t : derecha) t = menos + azar() % (mas - menos + 1);
        for (std::uint32_t& t : abajo) t = menos + azar() % (mas - menos + 1);
    }
    std::size_t esquinas() const { return derecha.size(); }

    template <class Ver>
    void calles(Esquina v, Ver ver) const {
        const std::uint32_t f = v / columnas, c = v % columnas;
        if (f > 0) ver(v - columnas, abajo[v - columnas]);
        if (c > 0) ver(v - 1, derecha[v - 1]);
        if (c + 1 < columnas) ver(v + 1, derecha[v]);
        if (f + 1 < filas) ver(v + columnas, abajo[v]);
    }
    /** Las calles que hay que recorrer como mínimo para ir de una a otra. */
    std::uint32_t manzanas(Esquina a, Esquina b) const {
        const int f = static_cast<int>(a / columnas) - static_cast<int>(b / columnas);
        const int c = static_cast<int>(a % columnas) - static_cast<int>(b % columnas);
        return static_cast<std::uint32_t>(std::abs(f) + std::abs(c));
    }
};

struct Viaje {
    std::uint32_t segundos = NUNCA;
    std::size_t cerradas = 0;
    std::vector<std::uint32_t> lejos;
    std::vector<char> cerrada;
};

// region: buscar
template <class Mapa, class Falta>
Viaje buscar(const Mapa& ciudad, Esquina origen, Esquina destino, Falta falta) {
    std::vector<std::uint32_t> lejos(ciudad.esquinas(), NUNCA);
    std::vector<char> cerrada(ciudad.esquinas());
    std::size_t cerradas = 0;
    std::priority_queue<std::pair<std::uint32_t, Esquina>, std::vector<std::pair<std::uint32_t, Esquina>>, std::greater<>> cola;
    lejos[origen] = 0;
    cola.emplace(falta(origen), origen);
    while (!cola.empty()) {
        const Esquina v = cola.top().second;
        cola.pop();
        if (cerrada[v]) continue;
        cerrada[v] = true, ++cerradas;
        if (v == destino) break;
        ciudad.calles(v, [&](Esquina w, std::uint32_t segundos) {
            if (lejos[v] + segundos >= lejos[w]) return;
            lejos[w] = lejos[v] + segundos;
            cola.emplace(lejos[w] + falta(w), w);
        });
    }
    return {lejos[destino], cerradas, std::move(lejos), std::move(cerrada)};
}
// endregion
