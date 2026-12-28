#include <cstdio>
#include <vector>

int main() {
    std::vector<int> notas{10, 20, 30};
    int fila = 0, columna = 2;
    std::printf("%d\n", notas[fila, columna]);
}
