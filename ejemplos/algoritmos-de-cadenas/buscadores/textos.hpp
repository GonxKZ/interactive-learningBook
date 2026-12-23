#pragma once

#include <fstream>
#include <iterator>
#include <random>
#include <string>
#include <vector>

struct Caso {
    std::string nombre, texto, patron;
};

inline std::string al_azar(std::mt19937& azar, std::size_t largo, int letras) {
    std::string s(largo, 'a');
    for (char& c : s) c = static_cast<char>('a' + azar() % static_cast<unsigned>(letras));
    return s;
}

// Medio millón de letras de cada clase, y un patrón de 16 que no está.
inline std::vector<Caso> casos() {
    constexpr std::size_t LARGO = 500'000;
    std::mt19937 azar(1969);
    std::ifstream archivo("libro.txt");
    const std::string pagina{std::istreambuf_iterator<char>(archivo), {}};
    std::string libro;
    while (libro.size() < LARGO) libro += pagina;
    libro.resize(LARGO);
    std::string veintiseis = al_azar(azar, LARGO, 26), cuatro = al_azar(azar, LARGO, 4);
    return {{"26 letras al azar", veintiseis, al_azar(azar, 16, 26)},
            {"este libro", libro, "de los servicios"},
            {"4 letras al azar", cuatro, al_azar(azar, 16, 4)},
            {"aaaa, y buscar a...ab", std::string(LARGO, 'a'), std::string(15, 'a') + 'b'},
            {"aaaa, y buscar ba...a", std::string(LARGO, 'a'), 'b' + std::string(15, 'a')},
            {"aaaa, y buscar a..b..a", std::string(LARGO, 'a'), std::string(8, 'a') + 'b' + std::string(7, 'a')}};
}
