#include <print>

[[gnu::noinline]] double mitad(int n) { return n / 2.0; }

int main() {
    int edad = 25;
    int entera = mitad(edad);
    std::println("mitad(edad) da {}", mitad(edad));
    std::println("mitad(edad) * 2 da {}", mitad(edad) * 2);
    std::println("guardada en un int, {}", entera);
    std::println("mitad('2') da {}", mitad('2'));
    std::println("mitad(true) da {}", mitad(true));
}
