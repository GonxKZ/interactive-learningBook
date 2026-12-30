#include <functional>
#include <print>
#include <vector>

struct Nave {
    int vida = 100;
    int avanzar(int pasos) const { return pasos * 10; }
};

int girar(int grados) { return grados % 360; }

int main() {
    std::vector<Nave> flota(1);
    Nave& nave = flota.front();
    auto sitio = flota.begin();

    std::println("{}", std::invoke(&Nave::avanzar, nave, 3));
    std::println("{}", std::invoke(&Nave::avanzar, &nave, 3));
    std::println("{}", std::invoke(&Nave::avanzar, sitio, 3));
    std::println("{}", std::invoke(&Nave::vida, std::ref(nave)));
    std::println("{}", std::invoke(&Nave::vida, sitio));
    std::println("{}", std::invoke(girar, 450));
}
