#pragma once
#include <cstdint>
#include <vector>

// region: entidad
struct Entidad {
    std::uint32_t indice : 20;
    std::uint32_t version : 12;
    bool operator==(const Entidad&) const = default;
};
static_assert(sizeof(Entidad) == 4);
// endregion

// region: entidades
class Entidades {
    std::vector<Entidad> casillas;
    std::uint32_t libres = 0;  // cuántas casillas hay vacías
    std::uint32_t primera = 0;  // y cuál es la primera

public:
    Entidad crea() {
        if (libres == 0) {
            const auto nueva = static_cast<std::uint32_t>(casillas.size());
            return casillas.emplace_back(nueva, 0u);
        }
        --libres;
        Entidad& casilla = casillas[primera];
        const std::uint32_t siguiente = casilla.indice;
        casilla.indice = primera;
        primera = siguiente;
        return casilla;
    }
    void destruye(Entidad e) {
        casillas[e.indice] = {primera, e.version + 1u};
        primera = e.indice;
        ++libres;
    }
    bool vive(Entidad e) const { return casillas[e.indice] == e; }
};
// endregion
