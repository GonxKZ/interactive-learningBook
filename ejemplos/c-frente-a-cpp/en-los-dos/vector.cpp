#include <cstdio>
#include <vector>

int main() {
    int n = CUANTOS;
    std::vector<int> fila(n);
    fila[0] = 1;
    std::printf("%zu bytes en la pila\n", sizeof fila);
    std::printf("%zu bytes en otra parte\n", fila.size() * sizeof(int));
}
