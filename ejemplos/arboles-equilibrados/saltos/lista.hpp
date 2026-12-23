#pragma once
#include <cstdint>
#include <memory>
#include <random>
#include <vector>

using Clave = std::uint64_t;

// region: lista
struct Lista {
    struct Nodo {
        Clave clave;
        std::vector<Nodo*> siguiente;  // uno por nivel
    };
    double p;  // la parte de los nodos que sube un nivel más
    std::mt19937_64 azar{7};
    std::vector<std::unique_ptr<Nodo>> nodos;
    Nodo cabeza{0, {}};

    explicit Lista(double parte) : p(parte) {}

    std::size_t echar_nivel() {
        std::size_t nivel = 1;
        while (std::uniform_real_distribution(0.0, 1.0)(azar) < p) ++nivel;
        return nivel;
    }
    // endregion

    // region: buscar
    // Avanza mientras no se pase. Cuando se va a pasar, baja un nivel.
    const Nodo* buscar(Clave k, long* pasos = nullptr) const {
        const Nodo* n = &cabeza;
        for (std::size_t nivel = cabeza.siguiente.size(); nivel-- > 0;) {
            while (n->siguiente[nivel] != nullptr && n->siguiente[nivel]->clave < k) {
                n = n->siguiente[nivel];
                if (pasos != nullptr) ++*pasos;
            }
            if (pasos != nullptr) ++*pasos;
        }
        n = n->siguiente[0];
        return n != nullptr && n->clave == k ? n : nullptr;
    }
    // endregion

    // region: insertar
    void insertar(Clave k) {
        const std::size_t niveles = echar_nivel();
        if (niveles > cabeza.siguiente.size()) cabeza.siguiente.resize(niveles, nullptr);
        nodos.push_back(std::make_unique<Nodo>(k, std::vector<Nodo*>(niveles)));
        Nodo* nuevo = nodos.back().get();
        Nodo* n = &cabeza;
        for (std::size_t nivel = cabeza.siguiente.size(); nivel-- > 0;) {
            while (n->siguiente[nivel] != nullptr && n->siguiente[nivel]->clave < k) n = n->siguiente[nivel];
            if (nivel < niveles) {
                nuevo->siguiente[nivel] = n->siguiente[nivel];
                n->siguiente[nivel] = nuevo;
            }
        }
    }
    // endregion
};
