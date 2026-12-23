#include <print>
#include <vector>
#include "monstruos.hpp"

// region: factory-method
struct Guarida {
    virtual ~Guarida() = default;
    // Lo que hacen todas. No sabe qué monstruo sale.
    std::vector<std::unique_ptr<Monstruo>> oleada(int cuantos) const {
        std::vector<std::unique_ptr<Monstruo>> salen;
        for (int i = 0; i < cuantos; ++i) salen.push_back(nuevo());
        return salen;
    }

protected:
    virtual std::unique_ptr<Monstruo> nuevo() const = 0;
};
struct Cueva : Guarida {
    std::unique_ptr<Monstruo> nuevo() const override {
        return std::make_unique<Duende>();
    }
};
struct Torre : Guarida {
    std::unique_ptr<Monstruo> nuevo() const override {
        return std::make_unique<Mago>();
    }
};
struct Volcan : Guarida {
    std::unique_ptr<Monstruo> nuevo() const override {
        return std::make_unique<Dragon>();
    }
};
// endregion

int main() {
    const Cueva cueva;
    const Torre torre;
    const Volcan volcan;
    for (const Guarida* g : {static_cast<const Guarida*>(&cueva),
                             static_cast<const Guarida*>(&torre),
                             static_cast<const Guarida*>(&volcan)})
        for (const auto& m : g->oleada(2)) std::print("{} ", m->nombre());
    std::println("");
}
