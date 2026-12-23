#pragma once
#include <array>
#include <cstddef>
#include <cstdint>
#include <memory>
#include <utility>
#include <vector>

// Un montículo de Fibonacci con enteros. Sin `bajar_la_clave` es uno binomial perezoso.
class Fibonacci {
public:
    // region: nodo
    struct Nodo {
        Nodo* padre = nullptr;
        Nodo* hijo = nullptr;       // Uno cualquiera. Los demás se encuentran por él.
        Nodo* anterior = this;      // Los hermanos forman un corro.
        Nodo* siguiente = this;
        std::uint32_t clave = 0;
        std::uint32_t dato = 0;
        std::uint32_t orden = 0;    // Cuántos hijos tiene.
        bool marcado = false;       // Si ya ha perdido uno.
    };
    // endregion

    long uniones = 0, cortes = 0;

    bool vacio() const { return cuantos_ == 0; }
    std::size_t cuantos() const { return cuantos_; }
    const Nodo* menor() const { return menor_; }

    // region: meter
    // El nuevo se queda suelto, como un árbol de uno.
    void meter(Nodo& n) {
        n.padre = n.hijo = nullptr;
        n.anterior = n.siguiente = &n;
        n.orden = 0;
        n.marcado = false;
        soltar_arriba(n);
        ++cuantos_;
    }
    // endregion

    // region: sacar
    Nodo& sacar() {
        Nodo& sale = *menor_;
        // Sus hijos pasan a ser árboles sueltos.
        while (Nodo* h = sale.hijo) {
            quitar_del_corro(*h, sale.hijo);
            h->padre = nullptr;
            h->marcado = false;
            poner_en_el_corro(*h, menor_);
        }
        Nodo* sueltos = menor_;
        quitar_del_corro(sale, sueltos);
        --cuantos_;
        juntar(sueltos);
        return sale;
    }
    // endregion

    // region: bajar-la-clave
    void bajar_la_clave(Nodo& n, std::uint32_t clave) {
        n.clave = clave;
        Nodo* p = n.padre;
        if (p != nullptr && clave < p->clave) {
            cortar(n);
            // Si el padre ya había perdido otro hijo, se corta también, y así hacia arriba.
            while (p->marcado) {
                Nodo* abuelo = p->padre;
                cortar(*p);
                p = abuelo;
            }
            if (p->padre != nullptr) p->marcado = true;
        }
        if (n.clave < menor_->clave) menor_ = &n;
    }
    // endregion

private:
    Nodo* menor_ = nullptr;  // Señala al menor de los sueltos, que es el menor de todos.
    std::size_t cuantos_ = 0;

    static void poner_en_el_corro(Nodo& n, Nodo*& corro) {
        if (corro == nullptr) {
            n.anterior = n.siguiente = &n;
            corro = &n;
            return;
        }
        n.anterior = corro;
        n.siguiente = corro->siguiente;
        n.siguiente->anterior = &n;
        corro->siguiente = &n;
    }
    static void quitar_del_corro(Nodo& n, Nodo*& corro) {
        if (n.siguiente == &n) {
            corro = nullptr;
            return;
        }
        if (corro == &n) corro = n.siguiente;
        n.anterior->siguiente = n.siguiente;
        n.siguiente->anterior = n.anterior;
    }
    void soltar_arriba(Nodo& n) {
        poner_en_el_corro(n, menor_);
        if (n.clave < menor_->clave) menor_ = &n;
    }

    // region: cortar
    void cortar(Nodo& n) {
        Nodo& p = *n.padre;
        quitar_del_corro(n, p.hijo);
        --p.orden;
        n.padre = nullptr;
        n.marcado = false;
        soltar_arriba(n);
        ++cortes;
    }
    // endregion

    // region: juntar
    // Mientras haya dos árboles del mismo orden, el de la raíz mayor se cuelga del otro.
    void juntar(Nodo* sueltos) {
        std::array<Nodo*, 64> de_orden{};
        while (sueltos != nullptr) {
            Nodo* a = sueltos;
            quitar_del_corro(*a, sueltos);
            while (Nodo* b = std::exchange(de_orden[a->orden], nullptr)) {
                if (b->clave < a->clave) std::swap(a, b);
                b->padre = a;
                poner_en_el_corro(*b, a->hijo);
                ++a->orden;
                ++uniones;
            }
            de_orden[a->orden] = a;
        }
        menor_ = nullptr;
        for (Nodo* a : de_orden)
            if (a != nullptr) soltar_arriba(*a);
    }
    // endregion
};
