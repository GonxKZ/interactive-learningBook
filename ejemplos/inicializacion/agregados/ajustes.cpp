#include <print>

struct Ajustes {
    int ancho = 1280;
    int alto = 720;
    bool completa;
};

void ver(Ajustes const& a) {
    std::println("{} {} {}", a.ancho, a.alto, a.completa);
}

int main() {
    ver({800, 600, true});
    ver({.alto = 1080});
    ver(Ajustes(800, 600));
    ver({});
}
