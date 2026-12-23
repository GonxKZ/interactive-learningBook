// Lo que puede pasar con el ratón y lo que se apunta de cada trazo.
#pragma once
#include <format>
#include <memory>
#include <print>
#include <string>
#include <variant>
#include <vector>

struct Punto {
    int x, y;
};

enum class Suceso { pulsa, mueve, suelta, escape };

inline std::string un_trazo(std::size_t puntos) {
    return std::format("un trazo de {}", puntos);
}

struct Diario {
    std::vector<std::string> lineas;
    void apunta(std::string l) { lineas.push_back(std::move(l)); }
};
