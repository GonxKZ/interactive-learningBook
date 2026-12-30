#pragma once
#include "indirecto.hpp"

// region: emisor
class Emisor {
public:
    Emisor();
    Emisor(const Emisor&);
    Emisor& operator=(const Emisor&);
    ~Emisor();
    void apaga();
    int vivas() const;

private:
    struct Dentro;
    Indirecto<Dentro> d;
};
// endregion
