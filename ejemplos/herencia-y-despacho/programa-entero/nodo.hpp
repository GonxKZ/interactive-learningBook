#include <memory>

struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

std::unique_ptr<Nodo> leer(int cuantos);
double calcular(const Nodo& nodo);
