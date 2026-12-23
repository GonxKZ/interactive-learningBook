#include <print>
#include <vector>

int main() {
    std::vector<int> notas{4, 6};
    auto nota = notas[0];
    nota = 9;
    std::println("{} {}", nota, notas[0]);

    std::vector<bool> aprobados{true, true};
    bool aprobado = aprobados[0];
    aprobado = false;
    std::println("{} {}", aprobado, aprobados[0]);
}
