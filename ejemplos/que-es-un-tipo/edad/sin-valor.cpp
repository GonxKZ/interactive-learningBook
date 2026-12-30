#include <print>

void otra() {
    volatile int nota = 1234;
    (void)nota;
}

int leer() {
    int edad;
    return edad;
}

int main() {
    otra();
    std::println("{}", leer());
}
