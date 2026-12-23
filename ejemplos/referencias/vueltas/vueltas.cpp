#include <print>
#include <vector>

int main() {
    std::vector<int> notas{4, 6, 8};
    for (int nota : notas) nota += 1;
    std::println("{} {} {}", notas[0], notas[1], notas[2]);
    for (int& nota : notas) nota += 1;
    std::println("{} {} {}", notas[0], notas[1], notas[2]);
}
