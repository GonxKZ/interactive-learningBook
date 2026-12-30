#include <print>

double mitad(int n) { return n / 2.0; }

int main() {
    int edad = 25;
    edad = 25.9;
    std::println("edad = 25.9 guarda {}", edad);
    std::println("mitad(25.9) da {}", mitad(25.9));
}
