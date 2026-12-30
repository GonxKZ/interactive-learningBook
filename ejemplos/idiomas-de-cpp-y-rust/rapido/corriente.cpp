#include "emisor.hpp"

struct Emisor::Dentro {
    double debe = 0;
    int vivas = 7;
};

Emisor::Emisor() : d{new Dentro} {}
Emisor::~Emisor() { delete d; }
int Emisor::vivas() const { return d->vivas; }
