#pragma once
#include <memory>

// region: puente
class Mapa {
public:
    Mapa();
    ~Mapa();
    int hierba() const;

private:
    struct Dentro;  // solo se sabe que existe
    std::unique_ptr<Dentro> dentro;
};
// endregion
