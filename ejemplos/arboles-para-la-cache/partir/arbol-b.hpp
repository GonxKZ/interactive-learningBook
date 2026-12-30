#pragma once
#include <algorithm>
#include <cstddef>
#include <memory>
#include <optional>
#include <utility>
#include <vector>

// Un árbol B. Cada nodo tiene entre K y 2K claves. La raíz puede tener menos.
template <std::size_t K>
struct ArbolB {
    // region: nodo
    struct Nodo {
        std::vector<int> claves;
        std::vector<std::unique_ptr<Nodo>> hijos;  // uno más que claves, o ninguno si es una hoja

        bool hoja() const { return hijos.empty(); }
    };
    // endregion

    std::unique_ptr<Nodo> raiz = std::make_unique<Nodo>();
    std::size_t leidos = 0, escritos = 0;

    // region: buscar
    bool contiene(int clave) {
        for (const Nodo* n = raiz.get();;) {
            ++leidos;
            const auto sitio = std::ranges::lower_bound(n->claves, clave);
            if (sitio != n->claves.end() && *sitio == clave) return true;
            if (n->hoja()) return false;
            n = n->hijos[std::size_t(sitio - n->claves.begin())].get();
        }
    }
    // endregion

    // region: partir
    // Lo que sube al padre cuando un nodo se parte.
    struct Sube {
        int clave;
        std::unique_ptr<Nodo> derecha;
    };

    // El nodo tiene 2K + 1 claves. Se queda las K primeras, las K últimas van a uno nuevo y la de en medio sube.
    std::optional<Sube> partir(Nodo& n) {
        auto nuevo = std::make_unique<Nodo>();
        const int mediana = n.claves[K];
        nuevo->claves.assign(n.claves.begin() + K + 1, n.claves.end());
        n.claves.resize(K);
        if (!n.hoja()) {
            nuevo->hijos.assign(std::move_iterator(n.hijos.begin() + K + 1), std::move_iterator(n.hijos.end()));
            n.hijos.resize(K + 1);
        }
        ++escritos;
        return Sube{mediana, std::move(nuevo)};
    }
    // endregion

    // region: insertar
    std::optional<Sube> insertar(Nodo& n, int clave) {
        ++leidos;
        const auto sitio = std::ranges::lower_bound(n.claves, clave);
        if (sitio != n.claves.end() && *sitio == clave) return {};
        if (n.hoja()) {
            n.claves.insert(sitio, clave);
        } else {
            const auto i = sitio - n.claves.begin();
            auto sube = insertar(*n.hijos[std::size_t(i)], clave);
            if (!sube) return {};
            n.claves.insert(sitio, sube->clave);
            n.hijos.insert(n.hijos.begin() + i + 1, std::move(sube->derecha));
        }
        ++escritos;
        if (n.claves.size() > 2 * K) return partir(n);
        return {};
    }

    void insertar(int clave) {
        auto sube = insertar(*raiz, clave);
        if (!sube) return;
        auto nueva = std::make_unique<Nodo>();
        nueva->claves.push_back(sube->clave);
        nueva->hijos.push_back(std::move(raiz));
        nueva->hijos.push_back(std::move(sube->derecha));
        raiz = std::move(nueva);
        ++escritos;
    }
    // endregion

    // region: arreglar
    // El hijo i se ha quedado con menos de K claves.
    void arreglar(Nodo& padre, std::size_t i) {
        Nodo& corto = *padre.hijos[i];
        if (corto.claves.size() >= K) return;
        if (i > 0 && padre.hijos[i - 1]->claves.size() > K) {
            pedir_a_la_izquierda(*padre.hijos[i - 1], padre.claves[i - 1], corto);
        } else if (i + 1 < padre.hijos.size() && padre.hijos[i + 1]->claves.size() > K) {
            pedir_a_la_derecha(corto, padre.claves[i], *padre.hijos[i + 1]);
        } else {
            fundir(padre, i > 0 ? i - 1 : i);
        }
    }

    // La última del hermano sube al padre y la que había en el padre baja.
    static void pedir_a_la_izquierda(Nodo& hermano, int& separa, Nodo& corto) {
        corto.claves.insert(corto.claves.begin(), std::exchange(separa, hermano.claves.back()));
        hermano.claves.pop_back();
        if (hermano.hoja()) return;
        corto.hijos.insert(corto.hijos.begin(), std::move(hermano.hijos.back()));
        hermano.hijos.pop_back();
    }

    static void pedir_a_la_derecha(Nodo& corto, int& separa, Nodo& hermano) {
        corto.claves.push_back(std::exchange(separa, hermano.claves.front()));
        hermano.claves.erase(hermano.claves.begin());
        if (hermano.hoja()) return;
        corto.hijos.push_back(std::move(hermano.hijos.front()));
        hermano.hijos.erase(hermano.hijos.begin());
    }

    // Los hijos i e i + 1 y la clave que los separaba caben en un solo nodo.
    static void fundir(Nodo& padre, std::size_t i) {
        Nodo& a = *padre.hijos[i];
        Nodo& b = *padre.hijos[i + 1];
        a.claves.push_back(padre.claves[i]);
        a.claves.insert(a.claves.end(), b.claves.begin(), b.claves.end());
        a.hijos.insert(a.hijos.end(), std::move_iterator(b.hijos.begin()), std::move_iterator(b.hijos.end()));
        padre.claves.erase(padre.claves.begin() + std::ptrdiff_t(i));
        padre.hijos.erase(padre.hijos.begin() + std::ptrdiff_t(i) + 1);
    }
    // endregion

    // region: quitar
    void quitar(Nodo& n, int clave) {
        const auto sitio = std::ranges::lower_bound(n.claves, clave);
        const auto i = std::size_t(sitio - n.claves.begin());
        const bool esta = sitio != n.claves.end() && *sitio == clave;
        if (n.hoja()) {
            if (esta) n.claves.erase(sitio);
        } else if (esta) {
            // Su sitio lo ocupa la siguiente, que está siempre en una hoja, y es a ella a la que se quita de allí.
            const Nodo* h = n.hijos[i + 1].get();
            while (!h->hoja()) h = h->hijos.front().get();
            *sitio = h->claves.front();
            quitar(*n.hijos[i + 1], *sitio);
            arreglar(n, i + 1);
        } else {
            quitar(*n.hijos[i], clave);
            arreglar(n, i);
        }
    }

    void quitar(int clave) {
        quitar(*raiz, clave);
        if (raiz->claves.empty() && !raiz->hoja()) raiz = std::move(raiz->hijos.front());
    }
    // endregion

    int altura() const {
        int h = 1;
        for (const Nodo* n = raiz.get(); !n->hoja(); n = n->hijos.front().get()) ++h;
        return h;
    }
};
