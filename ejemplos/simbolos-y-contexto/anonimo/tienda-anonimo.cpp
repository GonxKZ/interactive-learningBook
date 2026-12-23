#include <print>

namespace {
    int veces = 0;
}

void abrir_menu();

int main() {
    abrir_menu();
    std::println("tienda: {}", ++veces);
}
