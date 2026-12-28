#include "fuerzas.hpp"

// region: peso
class Peso final : public Fuerza {
    Vector2 calcula(Vector2, float masa) const override {
        return {0, -9.8F * masa};
    }
};
// endregion

int main() {
    const Peso peso;
    const Fuerza& f = peso;
    return static_cast<int>(f.en({0, 0}, -1).y);
}
