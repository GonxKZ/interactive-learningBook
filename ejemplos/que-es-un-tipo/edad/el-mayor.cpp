#include <print>

[[gnu::noinline]] int una_mas(int edad) { return edad + 1; }
[[gnu::noinline]] bool crece(int edad) { return edad + 1 > edad; }
[[gnu::noinline]] unsigned una_mas(unsigned edad) { return edad + 1; }

int main() {
    int edad = 2147483647;
    std::println("{} + 1 da {}", edad, una_mas(edad));
    std::println("{} + 1 > {} da {}", edad, edad, crece(edad));
    unsigned sin_signo = 4294967295;
    std::println("{} + 1 da {}", sin_signo, una_mas(sin_signo));
}
