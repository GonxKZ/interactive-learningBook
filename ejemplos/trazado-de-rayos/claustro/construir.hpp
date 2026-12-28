// Cuatro maneras de decidir por dónde se parte un nodo.
#pragma once
#include <functional>

#include "arbol.hpp"

struct Cosa {
    Caja caja;
    V centro;
    std::uint32_t cual;
};
using Cosas = std::span<Cosa>;

struct Corte {
    std::size_t izquierda = 0;  // cuántas van al primer hijo
    int eje = 0;
    float coste = INFINITO;
};

inline int eje_largo(const Caja& c) {
    const V d = c.mayor - c.menor;
    return d.x >= d.y && d.x >= d.z ? 0 : d.y >= d.z ? 1 : 2;
}
inline Caja centros_de(Cosas cosas) {
    Caja c;
    for (const Cosa& x : cosas) c.crece(x.centro);
    return c;
}
inline void ordena(Cosas cosas, int eje) {
    std::ranges::sort(cosas, {}, [eje](const Cosa& c) { return std::pair{c.centro[eje], c.cual}; });
}

// Por la mitad del espacio que ocupan los centros.
inline Corte por_el_medio(Cosas cosas) {
    const Caja c = centros_de(cosas);
    const int eje = eje_largo(c);
    const float medio = c.centro()[eje];
    const auto resto = std::ranges::partition(
        cosas, [&](const Cosa& x) { return x.centro[eje] < medio; });
    return {cosas.size() - resto.size(), eje, 0};
}
// Las mismas a cada lado.
inline Corte por_igual(Cosas cosas) {
    const int eje = eje_largo(centros_de(cosas));
    ordena(cosas, eje);
    return {cosas.size() / 2, eje, 0};
}

// Todos los cortes de los tres ejes. Se queda con el más barato.
inline Corte por_area(Cosas cosas) {
    Corte mejor;
    std::vector<float> derecha(cosas.size());
    for (int eje = 0; eje < 3; ++eje) {
        ordena(cosas, eje);
        Caja c;
        for (std::size_t i = cosas.size(); i-- > 1;) {
            c.crece(cosas[i].caja);
            derecha[i] = c.area() * static_cast<float>(cosas.size() - i);
        }
        c = {};
        for (std::size_t i = 1; i < cosas.size(); ++i) {
            c.crece(cosas[i - 1].caja);
            const float coste = c.area() * static_cast<float>(i) + derecha[i];
            if (coste < mejor.coste) mejor = {i, eje, coste};
        }
    }
    ordena(cosas, mejor.eje);
    return mejor;
}

// region: cubetas
// Solo los cortes que caen entre dos cubetas, en el eje más largo.
inline Corte por_cubetas(Cosas cosas, int K) {
    const Caja c = centros_de(cosas);
    const int eje = eje_largo(c);
    const float desde = c.menor[eje], ancho = c.mayor[eje] - desde;
    if (ancho <= 0) return {};
    const auto cubeta = [&](const Cosa& x) {
        const float parte = (x.centro[eje] - desde) / ancho;
        const float sitio = parte * static_cast<float>(K);
        return std::min(static_cast<int>(sitio), K - 1);
    };
    struct Cubeta {
        Caja caja;
        std::size_t cuantas = 0;
    };
    std::vector<Cubeta> cubetas(static_cast<std::size_t>(K));
    for (const Cosa& x : cosas) {  // una pasada, sin ordenar nada
        Cubeta& b = cubetas[static_cast<std::size_t>(cubeta(x))];
        b.caja.crece(x.caja), ++b.cuantas;
    }
    // endregion
    std::vector<float> derecha(cubetas.size());
    Cubeta junta;
    for (std::size_t i = cubetas.size(); i-- > 1;) {
        if (cubetas[i].cuantas > 0) junta.caja.crece(cubetas[i].caja);
        junta.cuantas += cubetas[i].cuantas;
        derecha[i] = junta.caja.area() * static_cast<float>(junta.cuantas);
    }
    Corte mejor;
    int donde = 0;
    junta = {};
    for (std::size_t i = 1; i < cubetas.size(); ++i) {
        if (cubetas[i - 1].cuantas > 0) junta.caja.crece(cubetas[i - 1].caja);
        junta.cuantas += cubetas[i - 1].cuantas;
        if (junta.cuantas == 0 || junta.cuantas == cosas.size()) continue;
        const float coste = junta.caja.area() * static_cast<float>(junta.cuantas) + derecha[i];
        if (coste < mejor.coste) mejor = {junta.cuantas, eje, coste}, donde = static_cast<int>(i);
    }
    std::ranges::partition(cosas, [&](const Cosa& x) { return cubeta(x) < donde; });
    return mejor;
}

// Una función que elige el corte, y otra que hace el árbol con él.
using Elige = std::function<Corte(Cosas)>;

inline std::vector<Cosa> cosas_de(const Escena& e) {
    std::vector<Cosa> cosas;
    for (std::uint32_t i = 0; i < e.size(); ++i) {
        const Caja c = caja_de(e[i]);
        cosas.push_back({c, c.centro(), i});
    }
    return cosas;
}

class Constructor {
public:
    Constructor(std::vector<Cosa> cosas, Elige elige, bool con_area) : cosas{std::move(cosas)}, elige{std::move(elige)}, con_area{con_area} {
        parte(this->cosas);
        for (const Cosa& c : this->cosas) a.orden.push_back(c.cual);
    }
    Arbol a;

private:
    static constexpr std::size_t CABEN = 4;
    std::vector<Cosa> cosas;
    Elige elige;
    bool con_area;

    // region: parte
    void parte(Cosas suyas) {
        const std::size_t yo = a.nodos.size();
        Caja caja;
        for (const Cosa& c : suyas) caja.crece(c.caja);
        a.nodos.push_back({caja, 0, 0, 0});
        const Corte c = suyas.size() > 1 ? elige(suyas) : Corte{};
        if (hoja(suyas.size(), caja.area(), c)) {
            const auto primera = suyas.data() - cosas.data();
            a.nodos[yo].otro = static_cast<std::uint32_t>(primera);
            a.nodos[yo].cuantas = static_cast<std::uint16_t>(suyas.size());
            return;
        }
        a.nodos[yo].eje = static_cast<std::uint8_t>(c.eje);
        parte(suyas.first(c.izquierda));  // queda justo detrás de su padre
        a.nodos[yo].otro = static_cast<std::uint32_t>(a.nodos.size());
        parte(suyas.subspan(c.izquierda));
    }
    // endregion

    bool hoja(std::size_t n, float area, const Corte& c) const {
        if (n == 1) return true;
        if (!con_area) return n <= CABEN || c.izquierda == 0 || c.izquierda == n;
        // Partir es una caja más y, en cada lado, sus triángulos.
        if (c.izquierda == 0) return true;
        return n <= 16 && area + c.coste >= area * static_cast<float>(n);
    }
};
