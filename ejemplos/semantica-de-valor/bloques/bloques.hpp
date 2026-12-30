#pragma once
#include <cstddef>
#include <print>
#include <vector>

// Numera los trozos de memoria que se piden, para poder seguirles la pista.
// No los libera hasta el final, y así pedirle que suelte uno dos veces no rompe nada.
struct Bloques {
    struct Uno {
        double* donde;
        int veces;
    };
    std::vector<Uno> todos;

    double* pedir(std::size_t n) {
        todos.push_back({new double[n], 0});
        std::println("    se pide el bloque {}", todos.size());
        return todos.back().donde;
    }

    int cual(const double* p) const {
        for (std::size_t i = 0; i < todos.size(); ++i)
            if (todos[i].donde == p) return int(i) + 1;
        return 0;
    }

    void soltar(double* p) {
        const int i = cual(p);
        if (i == 0) return;
        const bool repetido = todos[i - 1].veces++ > 0;
        std::println("    se suelta el bloque {}{}", i, repetido ? ", y ya estaba suelto" : "");
    }

    ~Bloques() {
        for (std::size_t i = 0; i < todos.size(); ++i) {
            if (todos[i].veces == 0) std::println("    nadie ha soltado el bloque {}", i + 1);
            delete[] todos[i].donde;
        }
    }
};

inline Bloques bloques;
