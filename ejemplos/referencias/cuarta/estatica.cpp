#include <print>

void anotar(int puntos) {
    int nota = puntos;
    static int& primera = nota;
    std::println("{}", primera);
}

int main() {
    anotar(7);
    anotar(3);
}
