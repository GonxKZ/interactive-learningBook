// Lo que los pasos se van dejando unos a otros.
#pragma once
#include <iostream>
#include <string>
#include <string_view>
#include <vector>

// region: comun
struct Texto {
    std::string letras;         // todas las palabras, una detrás de otra
    std::vector<int> palabras;  // en qué letra empieza cada una
    std::vector<int> lineas;    // con qué palabra empieza cada línea
};
struct Giro {
    int linea, palabra;  // qué línea es y por qué palabra empieza
};
// endregion

// region: pasos
void leer(std::istream& de, Texto& t);
void girar(const Texto& t, std::vector<Giro>& giros);
void preparar(const Texto& t, std::vector<Giro>& giros);
Giro sacar(const Texto& t, std::vector<Giro>& giros);  // el siguiente
void escribir(const Texto& t, std::vector<Giro>& giros);
// endregion
