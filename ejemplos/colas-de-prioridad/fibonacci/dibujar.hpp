#pragma once
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

#include "fibonacci.hpp"

using Nodo = Fibonacci::Nodo;

// Los nodos de un corro, ordenados por clave para que el dibujo no dependa de por dónde se empiece.
inline std::vector<const Nodo*> corro(const Nodo* uno) {
    std::vector<const Nodo*> v;
    if (uno == nullptr) return v;
    const Nodo* n = uno;
    do {
        v.push_back(n);
        n = n->siguiente;
    } while (n != uno);
    std::ranges::sort(v, {}, &Nodo::clave);
    return v;
}

// Un árbol, con los hijos entre paréntesis y un asterisco en los marcados.
inline std::string arbol(const Nodo& n) {
    std::string s = std::to_string(n.clave) + (n.marcado ? "*" : "");
    if (n.hijo == nullptr) return s;
    s += "(";
    for (const Nodo* h : corro(n.hijo)) s += (s.back() == '(' ? "" : " ") + arbol(*h);
    return s + ")";
}

inline void ensenar(const std::string& que, const Fibonacci& f) {
    std::cout << que << std::string(que.size() < 18 ? 18 - que.size() : 1, ' ');
    for (const Nodo* n : corro(f.menor())) std::cout << "  " << arbol(*n);
    std::cout << '\n';
}
