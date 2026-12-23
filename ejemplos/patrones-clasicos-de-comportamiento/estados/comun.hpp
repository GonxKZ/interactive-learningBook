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
    bool operator==(const Punto&) const = default;
};

enum class Suceso { pulsa, mueve, suelta, escape };

struct Diario {
    std::vector<std::string> lineas;
    std::vector<Punto> puntos;  // los de todos los trazos, seguidos
    void apunta(std::string l) { lineas.push_back(std::move(l)); }
    void apunta(const std::vector<Punto>& trazo) {
        lineas.push_back(std::format("un trazo de {}", trazo.size()));
        puntos.insert(puntos.end(), trazo.begin(), trazo.end());
    }
    bool operator==(const Diario&) const = default;
};
