#pragma once
#include <cstdint>
#include <vector>

using Clave = std::uint64_t;
constexpr Clave vacia = 0;
constexpr Clave lapida = ~Clave{0};

// Sondeo lineal en 2^bits casillas. Las claves no valen ni 0 ni todo unos.
struct Tabla {
    unsigned bits;
    std::vector<Clave> casilla;
    std::uint64_t miradas = 0;

    explicit Tabla(unsigned b) : bits(b), casilla(std::size_t{1} << b) {}

    std::uint64_t suya(Clave k) const { return k * 0xb7d3'5a1e'9c46'f02bu >> (64 - bits); }
    std::uint64_t siguiente(std::uint64_t i) const { return (i + 1) % casilla.size(); }

    // region: buscar
    bool esta(Clave k) {
        for (std::uint64_t i = suya(k);; i = siguiente(i)) {
            ++miradas;
            if (casilla[i] == k) return true;
            if (casilla[i] == vacia) return false;
        }
    }
    // endregion

    // region: poner
    void poner(Clave k) {
        std::uint64_t i = suya(k);
        while (casilla[i] != vacia && casilla[i] != lapida) i = siguiente(i);
        casilla[i] = k;
    }
    // endregion

    std::uint64_t donde(Clave k) const {
        std::uint64_t i = suya(k);
        while (casilla[i] != k) i = siguiente(i);
        return i;
    }

    // region: quitar
    void vaciar(Clave k) { casilla[donde(k)] = vacia; }

    void marcar(Clave k) { casilla[donde(k)] = lapida; }
    // endregion

    // region: cerrar
    // Tapa el hueco con la primera clave de detrás a la que el hueco le quede en el camino.
    void cerrar(Clave k) {
        std::uint64_t hueco = donde(k);
        for (std::uint64_t i = siguiente(hueco); casilla[i] != vacia; i = siguiente(i)) {
            const std::uint64_t recorrido = (i - suya(casilla[i])) % casilla.size();
            const std::uint64_t vuelta = (i - hueco) % casilla.size();
            if (recorrido >= vuelta) {
                casilla[hueco] = casilla[i];
                hueco = i;
            }
        }
        casilla[hueco] = vacia;
    }
    // endregion
};
