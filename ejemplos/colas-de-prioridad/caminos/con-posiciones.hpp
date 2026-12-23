#pragma once
#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <vector>

// Un montículo de vértices, ordenados por su distancia, que sabe en qué casilla está cada uno.
// Cada nodo tiene D hijos.
template <std::size_t D>
class ConPosiciones {
public:
    struct Par {
        std::uint32_t distancia, vertice;
    };
    static constexpr std::uint32_t FUERA = UINT32_MAX;

    explicit ConPosiciones(std::size_t vertices) : donde_(vertices, FUERA) {}

    bool vacio() const { return t_.empty(); }
    bool dentro(std::uint32_t v) const { return donde_[v] != FUERA; }

    // region: bajar-la-clave
    void bajar_la_clave(std::uint32_t v, std::uint32_t distancia) {
        const std::size_t i = donde_[v];
        subir(i, {distancia, v});
    }
    // endregion

    void meter(std::uint32_t v, std::uint32_t distancia) {
        t_.push_back({});
        subir(t_.size() - 1, {distancia, v});
    }

    Par sacar() {
        const Par menor = t_.front(), x = t_.back();
        t_.pop_back();
        donde_[menor.vertice] = FUERA;
        if (!t_.empty()) bajar(x);
        return menor;
    }

    // region: coherente
    bool coherente() const {
        for (std::size_t i = 0; i < t_.size(); ++i) {
            if (donde_[t_[i].vertice] != i) return false;
            if (i > 0 && t_[i].distancia < t_[(i - 1) / D].distancia) return false;
        }
        return true;
    }
    // endregion

private:
    std::vector<Par> t_;
    std::vector<std::uint32_t> donde_;

    // region: poner
    // Solo esta función escribe en las casillas, y apunta siempre dónde ha quedado cada uno.
    void poner(std::size_t i, Par p) {
        t_[i] = p;
        donde_[p.vertice] = std::uint32_t(i);
    }
    // endregion

    void subir(std::size_t i, Par x) {
        for (; i > 0 && x.distancia < t_[(i - 1) / D].distancia; i = (i - 1) / D) poner(i, t_[(i - 1) / D]);
        poner(i, x);
    }
    void bajar(Par x) {
        std::size_t i = 0;
        const std::size_t n = t_.size();
        while (D * i + 1 < n) {
            std::size_t hijo = D * i + 1;
            for (std::size_t h = hijo + 1; h < std::min(D * i + 1 + D, n); ++h)
                if (t_[h].distancia < t_[hijo].distancia) hijo = h;
            if (!(t_[hijo].distancia < x.distancia)) break;
            poner(i, t_[hijo]);
            i = hijo;
        }
        poner(i, x);
    }
};
