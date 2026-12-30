#include <print>

void escribir(int) { std::println("int"); }

template <typename T>
void escribir(T) { std::println("plantilla"); }

int main() {
    escribir(7);
    escribir('a');
    escribir(7L);
    escribir<>(7);
}
