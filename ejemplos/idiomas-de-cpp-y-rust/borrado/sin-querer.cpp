#include <memory>
#include <print>
#include <vector>

struct Fuerza {
    virtual ~Fuerza() = default;
    virtual float x() const = 0;
};
struct Viento final : Fuerza {
    float fuerza;
    explicit Viento(float f) : fuerza{f} {}
    float x() const override { return fuerza; }
};

int main() {
    // region: sin-querer
    using Campo = std::vector<std::shared_ptr<Fuerza>>;
    auto viento = std::make_shared<Viento>(1.0F);
    Campo playa{viento};
    Campo monte = playa;  // una copia del campo, para retocarla
    viento->fuerza = 30;  // el viento del monte
    std::println("en la playa {}, en el monte {}", playa[0]->x(),
                 monte[0]->x());
    // endregion
}
