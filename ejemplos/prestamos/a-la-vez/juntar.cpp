#include <cstdio>
#include <vector>

void anadir_todos(std::vector<int>& destino, const std::vector<int>& origen) {
    for (int nota : origen) {
        destino.push_back(nota);
    }
}

int main() {
    std::vector<int> notas{7, 8, 9};
    anadir_todos(notas, notas);
    std::printf("%zu\n", notas.size());
}
