#include <algorithm>
#include <print>
#include <vector>

bool menor(double a, double b) { return a < b; }

int main() {
    std::vector notas{5, 3, 9, 1, 7, 2, 8, 4};
    std::sort(notas.begin(), notas.end(), menor);
    std::println("{}", notas);
}
