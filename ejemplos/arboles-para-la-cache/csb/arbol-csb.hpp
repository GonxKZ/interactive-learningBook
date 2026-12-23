#pragma once
#include <algorithm>
#include <climits>
#include <memory>
#include <span>
#include <vector>

// Un árbol CSB+ de enteros que se construye de una vez a partir de las claves ordenadas.
class ArbolCsb {
public:
    // region: nodo
    // Los hijos de un nodo están seguidos en la memoria, y basta con saber dónde empieza el primero.
    struct alignas(64) Nodo {
        const Nodo* primero = nullptr;
        int cuantas = 0;
        int claves[13];
    };
    static_assert(sizeof(Nodo) == 64);
    // endregion

    // `por_nodo` son las claves que se ponen en cada nodo, para poder dejar sitio libre.
    ArbolCsb(std::span<const int> ordenadas, int por_nodo) {
        const auto hojas = trozos(ordenadas.size(), std::size_t(por_nodo));
        pisos_.push_back(vacios(hojas));
        std::vector<int> mayores;  // la mayor clave que cuelga de cada nodo del piso
        for (std::size_t i = 0; i < hojas; ++i) {
            const auto mias = ordenadas.subspan(i * std::size_t(por_nodo)).first(
                std::min(std::size_t(por_nodo), ordenadas.size() - i * std::size_t(por_nodo)));
            std::ranges::copy(mias, pisos_.back()[i].claves);
            pisos_.back()[i].cuantas = int(mias.size());
            mayores.push_back(mias.back());
        }
        const auto hijos = std::size_t(por_nodo) + 1;
        while (mayores.size() > 1) {
            const auto nodos = trozos(mayores.size(), hijos);
            auto piso = vacios(nodos);
            std::vector<int> suyas;
            for (std::size_t i = 0; i < nodos; ++i) {
                const std::size_t desde = i * hijos, hasta = std::min(desde + hijos, mayores.size());
                piso[i].primero = &pisos_.back()[desde];
                piso[i].cuantas = int(hasta - desde) - 1;
                std::copy(mayores.begin() + long(desde), mayores.begin() + long(hasta) - 1, piso[i].claves);
                suyas.push_back(mayores[hasta - 1]);
            }
            pisos_.push_back(std::move(piso));
            mayores = std::move(suyas);
        }
        ultima_ = &pisos_.front()[hojas - 1];
    }

    // region: buscar
    // Dónde está la primera clave que no es menor que x, o un puntero nulo.
    const int* buscar(int x) const {
        const Nodo* n = pisos_.back().get();
        while (n->primero) n = n->primero + menores(*n, x);
        const int i = menores(*n, x);
        if (i < n->cuantas) return &n->claves[i];
        return n == ultima_ ? nullptr : &n[1].claves[0];
    }
    // endregion

    int pisos() const { return int(pisos_.size()); }

private:
    static int menores(const Nodo& n, int x) {
        int m = 0;
        for (int c : n.claves) m += c < x;
        return m;
    }

    static std::size_t trozos(std::size_t cosas, std::size_t caben) { return (cosas + caben - 1) / caben; }

    static std::unique_ptr<Nodo[]> vacios(std::size_t n) {
        auto nodos = std::make_unique<Nodo[]>(n);
        for (std::size_t i = 0; i < n; ++i) std::ranges::fill(nodos[i].claves, INT_MAX);
        return nodos;
    }

    std::vector<std::unique_ptr<Nodo[]>> pisos_;  // de las hojas a la raíz
    const Nodo* ultima_;
};
