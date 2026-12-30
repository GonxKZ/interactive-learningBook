#include <cstddef>
#include <cstdio>
#include <set>

#include "arbol-mas.hpp"

int main() {
    using Nodo = ArbolMas<256>::Interior;
    std::printf("un nodo interior ocupa %zu bytes, y empieza en un múltiplo de %zu\n", sizeof(Nodo), alignof(Nodo));
    std::printf("  %2zu claves, en los bytes %zu a %zu\n", std::size(Nodo{}.claves), offsetof(Nodo, claves),
                offsetof(Nodo, claves) + sizeof(Nodo::claves) - 1);
    std::printf("  la cuenta, en el %zu\n", offsetof(Nodo, cuantas));
    std::printf("  %2zu hijos, en los bytes %zu a %zu\n", std::size(Nodo{}.hijos), offsetof(Nodo, hijos),
                offsetof(Nodo, hijos) + sizeof(Nodo::hijos) - 1);
    std::printf("un nodo de std::set<int> ocupa %zu bytes\n", sizeof(std::_Rb_tree_node<int>));
}
