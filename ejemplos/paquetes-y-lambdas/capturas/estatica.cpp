#include <print>

int main() {
    static int vida = 100;
    auto copia = [=] { return vida; };
    vida = 40;
    std::println("{}, {} byte", copia(), sizeof copia);
}
