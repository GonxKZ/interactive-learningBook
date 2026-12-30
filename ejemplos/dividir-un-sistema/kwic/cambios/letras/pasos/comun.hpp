// Lo que los pasos se van dejando unos a otros.
#pragma once
#include <iostream>
#include <string>
#include <string_view>
#include <vector>

// region: comun
struct Texto {
    std::vector<std::string> distintas;  // cada palabra, una sola vez
    std::vector<int> palabras;           // cuál de ellas es cada una
    std::vector<int> lineas;    // con qué palabra empieza cada línea
};
struct Giro {
    int linea, palabra;  // qué línea es y por qué palabra empieza
};
// endregion

// region: pasos
void leer(std::istream& de, Texto& t);
void girar(const Texto& t, std::vector<Giro>& giros);
void ordenar(const Texto& t, std::vector<Giro>& giros);
void escribir(const Texto& t, const std::vector<Giro>& giros);
// endregion
