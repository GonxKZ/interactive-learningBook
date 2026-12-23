#pragma once
#include <memory>

class Emisor {
public:
    Emisor();
    int vivas() const;

private:
    struct Dentro;
    std::unique_ptr<Dentro> d;
};
