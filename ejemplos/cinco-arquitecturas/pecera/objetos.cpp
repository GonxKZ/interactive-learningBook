// Primer programa: una jerarquía de clases. Cada partícula es un objeto suelto en la memoria dinámica
// y se mueve llamando a su método virtual a través de un puntero.
#include <algorithm>
#include <memory>
#include <vector>
#include "arquitecturas.h"
#include "clases.hpp"

namespace {

// region: clases
struct Particula {
    virtual void actualizar(float lado) = 0;
    virtual ~Particula() = default;
    uint32_t id;
    float x, y, vx, vy;
    float fx, fy; // lo que la empujan sus vecinas
    float brillo;
    uint32_t color, edad;
#if PALABRAS_FRIAS > 0
    uint32_t frio[PALABRAS_FRIAS];
#endif
};

struct Chispa : Particula {
    float propio[PROPIAS_CHISPA];
    void actualizar(float lado) override {
        integrar(x, y, vx, vy, fx, fy, brillo, lado, regla_de(Clase::chispa));
    }
};

struct Humo : Particula {
    float propio[PROPIAS_HUMO];
    void actualizar(float lado) override {
        integrar(x, y, vx, vy, fx, fy, brillo, lado, regla_de(Clase::humo));
    }
};

struct Metralla : Particula {
    float propio[PROPIAS_METRALLA];
    void actualizar(float lado) override {
        integrar(x, y, vx, vy, fx, fy, brillo, lado, regla_de(Clase::metralla));
    }
};
// endregion

#if CON_BRASA
// region: brasa
struct Brasa : Particula {
    float propio[PROPIAS_BRASA];
    void actualizar(float lado) override {
        integrar(x, y, vx, vy, fx, fy, brillo, lado, regla_de(Clase::brasa));
    }
};
// endregion
#endif

std::unique_ptr<Particula> crear(const partida &d) {
    std::unique_ptr<Particula> p;
    switch (d.clase) {
    case CHISPA: p = std::make_unique<Chispa>(); break;
    case HUMO: p = std::make_unique<Humo>(); break;
#if CON_BRASA
    // region: brasa-crear
    case BRASA: p = std::make_unique<Brasa>(); break;
    // endregion
#endif
    default: p = std::make_unique<Metralla>(); break;
    }
    p->id = d.id;
    p->x = d.x;
    p->y = d.y;
    p->vx = d.vx;
    p->vy = d.vy;
    p->brillo = d.brillo;
    p->color = d.color;
    p->edad = d.edad;
    return p;
}

std::vector<std::unique_ptr<Particula>> particulas;

// El generador del modelo, para barajar los punteros siempre igual.
uint32_t mulberry32(uint32_t &estado) {
    uint32_t z = (estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}

} // namespace

void objetos_crear(const partida *p, int cuantas, int barajados, uint32_t semilla) {
    new (&particulas) std::vector<std::unique_ptr<Particula>>;
    particulas.reserve(static_cast<size_t>(cuantas));
    for (int i = 0; i < cuantas; ++i) particulas.push_back(crear(p[i]));
    if (!barajados) return;
    // Los objetos se quedan donde están y cambia el orden de los punteros, como en un programa que
    // lleva un rato creando y destruyendo. Es la misma permutación que `barajar` en el libro.
    for (int64_t ultimo = cuantas - 1; ultimo > 0; --ultimo) {
        auto otro = static_cast<int64_t>((static_cast<uint64_t>(mulberry32(semilla)) * static_cast<uint64_t>(ultimo + 1)) >> 32);
        std::rotate(particulas.begin() + otro, particulas.begin() + otro + 1, particulas.begin() + ultimo + 1);
    }
}

// region: fotograma
void objetos_fotograma(float lado) {
    for (auto &p : particulas) p->actualizar(lado);
}
// endregion

void objetos_leer(partida *por_id) {
    for (auto &p : particulas) {
        partida &d = por_id[p->id];
        d.id = p->id;
        d.x = p->x;
        d.y = p->y;
        d.vx = p->vx;
        d.vy = p->vy;
        d.brillo = p->brillo;
    }
}

void objetos_empujar(const partida *por_id) {
    for (auto &p : particulas) {
        p->fx = por_id[p->id].fx;
        p->fy = por_id[p->id].fy;
    }
}

// Dónde está, en la tabla virtual de cada clase, la entrada de `actualizar`.
void objetos_tablas(void (*anotar)(int, const void *)) {
    const Chispa chispa{};
    const Humo humo{};
    const Metralla metralla{};
    anotar(CHISPA, *reinterpret_cast<const void *const *>(&chispa));
    anotar(HUMO, *reinterpret_cast<const void *const *>(&humo));
    anotar(METRALLA, *reinterpret_cast<const void *const *>(&metralla));
#if CON_BRASA
    const Brasa brasa{};
    anotar(BRASA, *reinterpret_cast<const void *const *>(&brasa));
#endif
}
