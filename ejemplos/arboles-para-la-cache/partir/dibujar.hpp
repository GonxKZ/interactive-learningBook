#pragma once
#include <iostream>
#include <vector>

// Un piso por barra, y cada nodo entre corchetes.
template <class Arbol>
void dibujar(const Arbol& a) {
    std::vector<const typename Arbol::Nodo*> piso{a.raiz.get()};
    while (!piso.empty()) {
        std::vector<const typename Arbol::Nodo*> siguiente;
        for (const auto* n : piso) {
            std::cout << '[';
            for (std::size_t i = 0; i < n->claves.size(); ++i) std::cout << (i ? " " : "") << n->claves[i];
            std::cout << ']';
            for (const auto& h : n->hijos) siguiente.push_back(h.get());
        }
        if (!siguiente.empty()) std::cout << "  /  ";
        piso = std::move(siguiente);
    }
    std::cout << '\n';
}
