#include <memory>
#include <print>
#include <stdexcept>
#include <vector>

// region: tramo
struct Aviso {
    const char* nombre;
    explicit Aviso(const char* n) : nombre{n} {}
    ~Aviso() { std::println("muere {}", nombre); }
};

void preparar() {
    Aviso* suelto = new Aviso{"el del puntero"};
    std::vector<Aviso> dentro;
    dentro.emplace_back("el del vector");
    if (dentro.size() == 1) throw std::runtime_error{"algo va mal"};
    delete suelto;
}
// endregion

int main() {
    try {
        preparar();
    } catch (const std::runtime_error& e) {
        std::println("capturada: {}", e.what());
    }
}
