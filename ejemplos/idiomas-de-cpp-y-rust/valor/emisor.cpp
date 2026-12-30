#include "emisor.hpp"

// region: dentro
struct Emisor::Dentro {
    int vivas = 7;
};
Emisor::Emisor() = default;
Emisor::Emisor(const Emisor&) = default;
Emisor& Emisor::operator=(const Emisor&) = default;
Emisor::~Emisor() = default;
void Emisor::apaga() { d->vivas = 0; }
int Emisor::vivas() const { return d->vivas; }
// endregion
