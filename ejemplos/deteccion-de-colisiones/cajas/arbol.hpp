#pragma once
#include <functional>
#include <numeric>
#include <queue>

#include "caja.hpp"

// region: nodo
struct Nodo {
    Caja caja;
    int objeto;  // qué cosa del juego es, si es una hoja
    int padre;
    int hijo1;
    int hijo2;
    bool esHoja;
};
// endregion

inline constexpr int nadie = -1;

struct Arbol {
    std::vector<Nodo> nodos;
    std::vector<int> libres;
    int raiz = nadie;
    long miradosAlInsertar = 0;

    Nodo& en(int i) { return nodos[static_cast<std::size_t>(i)]; }
    const Nodo& en(int i) const { return nodos[static_cast<std::size_t>(i)]; }

    int nuevo(const Nodo& n) {
        if (!libres.empty()) {
            const int i = libres.back();
            libres.pop_back();
            en(i) = n;
            return i;
        }
        nodos.push_back(n);
        return static_cast<int>(nodos.size()) - 1;
    }

    // region: hermano
    // El nodo junto al que cuesta menos área poner `caja`.
    int mejorHermano(const Caja& caja) {
        struct Candidato {
            float heredado;  // lo que ya han crecido los de encima
            int nodo;
            bool operator>(const Candidato& o) const {
                return heredado > o.heredado;
            }
        };
        std::priority_queue<Candidato, std::vector<Candidato>,
                            std::greater<>> cola;
        cola.push({0, raiz});
        int mejor = raiz;
        float menor = INFINITY;
        while (!cola.empty()) {
            const auto [heredado, i] = cola.top();
            cola.pop();
            ++miradosAlInsertar;
            const Nodo& n = en(i);
            const float junto = area(unir(n.caja, caja));
            if (junto + heredado < menor) {
                menor = junto + heredado;
                mejor = i;
            }
            const float baja = heredado + junto - area(n.caja);
            if (!n.esHoja && area(caja) + baja < menor) {
                cola.push({baja, n.hijo1});
                cola.push({baja, n.hijo2});
            }
        }
        return mejor;
    }
    // endregion

    // region: insertar
    int insertar(int objeto, const Caja& caja, bool rotar) {
        const int hoja = nuevo({caja, objeto, nadie, nadie, nadie, true});
        if (raiz == nadie) return raiz = hoja;
        const int hermano = mejorHermano(caja);
        const int abuelo = en(hermano).padre;
        const int padre = nuevo({unir(caja, en(hermano).caja), nadie,
                                 abuelo, hermano, hoja, false});
        cambiarHijo(abuelo, hermano, padre);
        en(hermano).padre = padre;
        en(hoja).padre = padre;
        subirAjustando(padre, rotar);
        return hoja;
    }
    // endregion

    void cambiarHijo(int padre, int viejo, int otro) {
        if (padre == nadie)
            raiz = otro;
        else if (en(padre).hijo1 == viejo)
            en(padre).hijo1 = otro;
        else
            en(padre).hijo2 = otro;
    }

    void quitar(int hoja) {
        const int padre = en(hoja).padre;
        libres.push_back(hoja);
        if (padre == nadie) {
            raiz = nadie;
            return;
        }
        const int hermano =
            en(padre).hijo1 == hoja ? en(padre).hijo2 : en(padre).hijo1;
        const int abuelo = en(padre).padre;
        cambiarHijo(abuelo, padre, hermano);
        en(hermano).padre = abuelo;
        libres.push_back(padre);
        subirAjustando(abuelo, false);
    }

    void subirAjustando(int i, bool rotar) {
        for (; i != nadie; i = en(i).padre) {
            en(i).caja = unir(en(en(i).hijo1).caja, en(en(i).hijo2).caja);
            if (rotar) rotarSiMejora(i);
        }
    }

    // region: rotar
    // Cambia un hijo de `a` por un nieto si así baja el área del otro.
    void rotarSiMejora(int a) {
        float mejor = 0;
        int sube = nadie, baja = nadie;
        const auto probar = [&](int hijo, int otro) {
            if (en(otro).esHoja) return;
            const int f = en(otro).hijo1, g = en(otro).hijo2;
            const float antes = area(en(otro).caja);
            // Si sube f, en `otro` se quedan g y el que baja.
            const Caja& suya = en(hijo).caja;
            const float conG = area(unir(suya, en(g).caja)) - antes;
            const float conF = area(unir(suya, en(f).caja)) - antes;
            if (conG < mejor) mejor = conG, sube = f, baja = hijo;
            if (conF < mejor) mejor = conF, sube = g, baja = hijo;
        };
        probar(en(a).hijo1, en(a).hijo2);
        probar(en(a).hijo2, en(a).hijo1);
        if (sube == nadie) return;
        const int otro = en(sube).padre;
        cambiarHijo(a, baja, sube);
        cambiarHijo(otro, sube, baja);
        en(sube).padre = a;
        en(baja).padre = otro;
        const Nodo& o = en(otro);
        en(otro).caja = unir(en(o.hijo1).caja, en(o.hijo2).caja);
    }
    // endregion

    // La suma de las áreas de los nodos de dentro.
    double coste() const {
        double suma = 0;
        recorrer([&](const Nodo& n, int) { suma += n.esHoja ? 0 : area(n.caja); });
        return suma;
    }

    int altura() const {
        int mayor = 0;
        recorrer([&](const Nodo&, int nivel) { mayor = std::max(mayor, nivel); });
        return mayor;
    }

    template <class F>
    void recorrer(F&& f) const {
        if (raiz == nadie) return;
        std::vector<std::pair<int, int>> pila{{raiz, 0}};
        while (!pila.empty()) {
            const auto [i, nivel] = pila.back();
            pila.pop_back();
            f(en(i), nivel);
            if (!en(i).esHoja) {
                pila.emplace_back(en(i).hijo1, nivel + 1);
                pila.emplace_back(en(i).hijo2, nivel + 1);
            }
        }
    }

    // region: consultar
    // Llama a `f` con cada cosa cuya caja se solapa con `caja`.
    template <class F>
    long consultar(const Caja& caja, F&& f) const {
        long pruebas = 0;
        std::vector<int> pila{raiz};
        while (!pila.empty()) {
            const Nodo& n = en(pila.back());
            pila.pop_back();
            ++pruebas;
            if (!solapan(n.caja, caja)) continue;
            if (n.esHoja) {
                f(n.objeto);
            } else {
                pila.push_back(n.hijo1);
                pila.push_back(n.hijo2);
            }
        }
        return pruebas;
    }
    // endregion
};

// region: rayo
// El rayo va de `p` a `p + d`. Entra en la caja por la última cara de las
// de entrada y sale por la primera de las de salida.
struct Rayo {
    Vec3 p, d;
};

bool toca(const Rayo& r, const Caja& c) {
    float entra = 0, sale = 1;
    const auto eje = [&](float p, float d, float desde, float hasta) {
        const float t1 = (desde - p) / d, t2 = (hasta - p) / d;
        entra = std::max(entra, std::min(t1, t2));
        sale = std::min(sale, std::max(t1, t2));
    };
    eje(r.p.x, r.d.x, c.desde.x, c.hasta.x);
    eje(r.p.y, r.d.y, c.desde.y, c.hasta.y);
    eje(r.p.z, r.d.z, c.desde.z, c.hasta.z);
    return entra <= sale;
}
// endregion
