#include <iostream>
#include <memory>

struct Nodo {
    virtual double valor() const = 0;
};

struct Numero : Nodo {
    double valor() const override { return 2; }
    ~Numero() { std::cout << "muere el número" << std::endl; }
};

int main() {
    // region: usar
    std::shared_ptr<Nodo> nodo = std::make_shared<Numero>();
    nodo.reset();
    std::cout << "fin" << std::endl;
    // endregion
}
