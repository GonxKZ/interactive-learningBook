#include <vector>

template <typename Lista>
int contar(Lista const& lista, Lista::value_type buscado) {
    int cuantos = 0;
    for (auto const& x : lista) cuantos += x == buscado;
    return cuantos;
}

int main() { return contar(std::vector{7, 9, 7}, 7) - 2; }
