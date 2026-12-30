#include <print>
#include "monstruos.hpp"

struct Ogro : Monstruo {
    std::string nombre() const override { return "ogro"; }
};
struct Momia : Monstruo {
    std::string nombre() const override { return "momia"; }
};
struct Escorpion : Monstruo {
    std::string nombre() const override { return "escorpión"; }
};

template <class M>
std::unique_ptr<Monstruo> nuevo() {
    return std::make_unique<M>();
}

// region: temas
struct Tema {  // una familia de cosas que tienen que ir juntas
    std::unique_ptr<Monstruo> (*guardia)();
    std::unique_ptr<Monstruo> (*jefe)();
    const char* pared;
};
constexpr Tema bosque{nuevo<Duende>, nuevo<Ogro>, "zarzas"};
constexpr Tema desierto{nuevo<Escorpion>, nuevo<Momia>, "arena"};

void sala(const Tema& tema) {
    std::println("paredes de {}, {} en la puerta y {} al fondo", tema.pared,
                 tema.guardia()->nombre(), tema.jefe()->nombre());
}
// endregion

int main() {
    sala(bosque);
    sala(desierto);
}
