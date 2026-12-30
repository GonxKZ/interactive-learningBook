#pragma once
#include <memory>

#include "vector2.hpp"

// region: escondido
class Emisor {
public:
    Emisor(Vector2 donde, float por_segundo);
    ~Emisor();
    void avanza(float segundos);
    int vivas() const;

private:
    struct Dentro;
    std::unique_ptr<Dentro> d;
};
// endregion
