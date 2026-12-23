// Lo único que sabe cómo se guardan las letras.
#pragma once
#include <string>
#include <string_view>
#include <vector>

// region: lineas
class Lineas {
public:
    void empezar_linea();
    void poner(std::string_view palabra);  // al final de la última línea

    int cuantas() const;
    int palabras(int linea) const;
    std::string_view palabra(int linea, int i) const;

private:
    std::string letras;
    std::vector<int> principios;  // en qué letra empieza cada palabra
    std::vector<int> primeras;    // con qué palabra empieza cada línea
};
// endregion
