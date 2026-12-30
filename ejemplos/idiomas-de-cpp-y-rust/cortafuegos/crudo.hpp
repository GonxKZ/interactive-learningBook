#pragma once
#include "vector2.hpp"

// region: crudo
class Emisor {
public:
    Emisor(Vector2 donde, float por_segundo);
    ~Emisor();
    Emisor(const Emisor&) = delete;
    Emisor& operator=(const Emisor&) = delete;
    void avanza(float segundos);
    int vivas() const;

private:
    struct Dentro;
    Dentro* d;
};
// endregion
