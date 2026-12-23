#include <iostream>
#include <string>

// region: clases
struct Nodo {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Texto : Nodo {
    std::string letras = "un texto que no cabe dentro del propio objeto";
    double valor() const override { return 0; }
    ~Texto() { std::cout << "muere el texto" << std::endl; }
};
// endregion

int main() {
    // region: usar
    Nodo* nodo = new Texto;
    delete nodo;
    std::cout << "fin" << std::endl;
    // endregion
}
