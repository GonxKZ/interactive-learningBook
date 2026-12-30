#include <vector>

int una(const std::vector<int> &notas, std::size_t cual) {
    return notas[cual];
}

int todas(const std::vector<int> &notas) {
    int suma = 0;
    for (std::size_t i = 0; i < notas.size(); i += 1)
        suma += notas[i];
    return suma;
}
