#include <print>

int puntos = 1;

int premio() {
    puntos = 10;
    return 100;
}

int main() {
    int total = puntos + premio();
    std::println("{}", total);
}
