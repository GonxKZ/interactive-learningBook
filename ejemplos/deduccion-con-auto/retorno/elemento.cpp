#include <print>
#include <vector>

auto por_valor(std::vector<int>& v, int i) { return v[i]; }
decltype(auto) tal_cual(std::vector<int>& v, int i) { return v[i]; }

int main() {
    std::vector<int> notas{4, 6, 8};
    tal_cual(notas, 0) = 10;
    int copia = por_valor(notas, 1);
    std::println("{} {}", notas[0], copia);
}
