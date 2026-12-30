#include <cstdint>
#include <memory>
#include <print>
#include <string>
#include <vector>

long leidos = 0;  // bytes traídos del disco

// region: imagen
struct Imagen {
    virtual ~Imagen() = default;
    virtual int ancho() const = 0;
    virtual void dibuja() = 0;
};

struct Retrato : Imagen {  // 256 x 256, con cuatro bytes por píxel
    Retrato() : pixeles(256 * 256 * 4) { leidos += 256 * 256 * 4; }
    int ancho() const override { return 256; }
    void dibuja() override { pixeles[0] = 1; }
    std::vector<std::uint8_t> pixeles;
};
// endregion

// region: aplazado
struct RetratoAplazado : Imagen {
    int ancho() const override { return 256; }  // lo sabe sin cargarlo
    void dibuja() override {
        if (!de_verdad) de_verdad = std::make_unique<Retrato>();
        de_verdad->dibuja();
    }
    std::unique_ptr<Retrato> de_verdad;
};
// endregion

template <class I>
void menu(const char* nombre) {
    leidos = 0;
    std::vector<std::unique_ptr<Imagen>> todos;
    for (int i = 0; i < 100; ++i) todos.push_back(std::make_unique<I>());
    int ancho = 0;
    for (const auto& r : todos) ancho += r->ancho();
    const long al_abrir = leidos;
    std::print("{:<12}{:>8.1f} MB al abrir", nombre, al_abrir / 1e6);
    for (int i = 0; i < 3; ++i) todos[i]->dibuja();
    std::println("{:>8.1f} MB al dibujar tres", (leidos - al_abrir) / 1e6);
}

int main() {
    menu<Retrato>("de verdad");
    menu<RetratoAplazado>("aplazados");
}
