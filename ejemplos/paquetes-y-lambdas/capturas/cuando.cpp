#include <print>

int main() {
    int vida = 100;
    auto copia = [vida] { return vida; };
    auto referencia = [&vida] { return vida; };
    vida = 40;
    std::println("{} {}", copia(), referencia());
}
