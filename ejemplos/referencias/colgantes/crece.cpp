#include <print>
#include <vector>

int main() {
    std::vector<int> notas{7, 8, 9};
    int& primera = notas[0];
    notas.push_back(10);
    std::println("{}", primera);
}
