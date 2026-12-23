#include <print>

struct Nave {
    int vida = 100;
    auto por_direccion() { return [this] { return vida; }; }
    auto por_copia() { return [*this] { return vida; }; }
};

int main() {
    Nave nave;
    auto a = nave.por_direccion();
    auto b = nave.por_copia();
    nave.vida = 40;
    std::println("{} {}", a(), b());
}
