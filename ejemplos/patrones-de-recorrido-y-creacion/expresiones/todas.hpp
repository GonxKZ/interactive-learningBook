// Una expresión al azar, y cómo se pasa a las otras cuatro formas.
#pragma once
#include <random>
#include "seguido.hpp"
#include "variante.hpp"
#include "visitante.hpp"

inline seguido::Arbol al_azar(std::mt19937& azar, int hojas) {
    if (hojas == 1) {
        if (azar() % 2) return {{'n', 0, static_cast<int>(azar() % 19) - 9.0}};
        return {{'v', static_cast<std::uint32_t>(azar() % 3), 0}};
    }
    const int izquierda =
        1 + static_cast<int>(azar() % static_cast<unsigned>(hojas - 1));
    seguido::Arbol todo = al_azar(azar, izquierda);
    const auto corre = static_cast<std::uint32_t>(todo.size());
    for (seguido::Nodo n : al_azar(azar, hojas - izquierda)) {
        if (n.clase != 'n' && n.clase != 'v') n.cual += corre;
        todo.push_back(n);
    }
    todo.push_back({"+-*"[azar() % 3], corre - 1, 0});
    return todo;
}

// region: levanta
// Crea los nodos en el orden del array. Los hijos ya están en la pila
// cuando le toca al padre.
template <class P, class Num, class Var, class Bin>
P levanta(const seguido::Arbol& arbol, Num numero, Var variable, Bin binaria) {
    std::vector<P> pila;
    for (const seguido::Nodo& n : arbol) {
        if (n.clase == 'n') {
            pila.push_back(numero(n.valor));
        } else if (n.clase == 'v') {
            pila.push_back(variable(static_cast<int>(n.cual)));
        } else {
            P b = std::move(pila.back());
            pila.pop_back();
            P a = std::move(pila.back());
            pila.back() = binaria(n.clase, std::move(a), std::move(b));
        }
    }
    return std::move(pila.back());
}
// endregion

inline std::unique_ptr<Nodo> a_objetos(const seguido::Arbol& arbol) {
    using P = std::unique_ptr<Nodo>;
    return levanta<P>(
        arbol, [](double n) { return std::make_unique<Numero>(n); },
        [](int c) { return std::make_unique<Variable>(c); },
        [](char s, P a, P b) {
            return std::make_unique<Binaria>(s, std::move(a), std::move(b));
        });
}
inline std::unique_ptr<visitado::Nodo> a_visitado(const seguido::Arbol& arbol) {
    using P = std::unique_ptr<visitado::Nodo>;
    return levanta<P>(
        arbol, [](double n) { return std::make_unique<visitado::Numero>(n); },
        [](int c) { return std::make_unique<visitado::Variable>(c); },
        [](char s, P a, P b) {
            return std::make_unique<visitado::Binaria>(s, std::move(a),
                                                       std::move(b));
        });
}
inline std::unique_ptr<variante::Nodo> a_variante(const seguido::Arbol& arbol) {
    using N = variante::Nodo;
    using P = std::unique_ptr<N>;
    return levanta<P>(
        arbol,
        [](double n) { return std::make_unique<N>(variante::Numero{n}); },
        [](int c) { return std::make_unique<N>(variante::Variable{c}); },
        [](char s, P a, P b) {
            return std::make_unique<N>(
                variante::Binaria{s, std::move(a), std::move(b)});
        });
}

// region: ordenes
inline ordenes::Codigo a_ordenes(const seguido::Arbol& arbol) {
    ordenes::Codigo codigo;
    for (const seguido::Nodo& n : arbol) {
        codigo.push_back(static_cast<std::uint8_t>(n.clase));
        if (n.clase == 'v') codigo.push_back(static_cast<std::uint8_t>(n.cual));
        if (n.clase != 'n') continue;
        codigo.resize(codigo.size() + 8);
        std::memcpy(&codigo[codigo.size() - 8], &n.valor, 8);
    }
    return codigo;
}
// endregion
