// Tercer programa: un std::variant por partícula, todos seguidos en un vector. Cada elemento ocupa lo
// que la clase más grande, más el índice que dice cuál de ellas guarda.
#include <new>
#include <variant>
#include <vector>
#include "arquitecturas.h"
#include "clases.hpp"

namespace {

// region: clases
template <Clase clase, int propias> struct De {
    uint32_t id;
    float x, y, vx, vy;
    float fx, fy; // lo que la empujan sus vecinas
    float brillo;
    uint32_t color, edad;
#if PALABRAS_FRIAS > 0
    uint32_t frio[PALABRAS_FRIAS];
#endif
    float propio[propias];
    void actualizar(float lado) {
        integrar(x, y, vx, vy, fx, fy, brillo, lado, regla_de(clase));
    }
};

using Chispa = De<Clase::chispa, PROPIAS_CHISPA>;
using Humo = De<Clase::humo, PROPIAS_HUMO>;
using Metralla = De<Clase::metralla, PROPIAS_METRALLA>;
// endregion

#if CON_BRASA
// region: brasa
using Brasa = De<Clase::brasa, PROPIAS_BRASA>;
using Particula = std::variant<Chispa, Humo, Metralla, Brasa>;
// endregion
#else
// region: variante
using Particula = std::variant<Chispa, Humo, Metralla>;
// endregion
#endif

std::vector<Particula> particulas;

template <typename T> T con(const partida &d) {
    return {d.id, d.x, d.y, d.vx, d.vy, 0.0f, 0.0f, d.brillo, d.color, d.edad,
#if PALABRAS_FRIAS > 0
            {},
#endif
            {}};
}

} // namespace

void variante_crear(const partida *p, int cuantas) {
    new (&particulas) std::vector<Particula>;
    particulas.reserve(static_cast<size_t>(cuantas));
    for (int i = 0; i < cuantas; ++i) {
        switch (p[i].clase) {
        case CHISPA: particulas.emplace_back(con<Chispa>(p[i])); break;
        case HUMO: particulas.emplace_back(con<Humo>(p[i])); break;
#if CON_BRASA
        // region: brasa-crear
        case BRASA: particulas.emplace_back(con<Brasa>(p[i])); break;
        // endregion
#endif
        default: particulas.emplace_back(con<Metralla>(p[i])); break;
        }
    }
}

// region: fotograma
void variante_fotograma(float lado) {
    for (Particula &p : particulas) std::visit([lado](auto &q) { q.actualizar(lado); }, p);
}
// endregion

void variante_leer(partida *por_id) {
    for (const Particula &p : particulas) {
        std::visit(
            [por_id](const auto &q) {
                partida &d = por_id[q.id];
                d.id = q.id;
                d.x = q.x;
                d.y = q.y;
                d.vx = q.vx;
                d.vy = q.vy;
                d.brillo = q.brillo;
            },
            p);
    }
}

void variante_empujar(const partida *por_id) {
    for (Particula &p : particulas) {
        std::visit(
            [por_id](auto &q) {
                q.fx = por_id[q.id].fx;
                q.fy = por_id[q.id].fy;
            },
            p);
    }
}
