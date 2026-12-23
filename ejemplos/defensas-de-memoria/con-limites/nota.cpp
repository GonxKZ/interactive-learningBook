#include <cstdlib>
#include <print>
#include <vector>

int main(int, char **palabra) {
    std::vector<int> notas{7, 5, 9};
    std::size_t cual = std::strtoul(palabra[1], nullptr, 10);
    std::println("nota {}: {}", cual, notas[cual]);
}
