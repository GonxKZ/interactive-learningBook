#include <iostream>
#include <memory>

// region: nodo
struct Nodo {
    char nombre;
    std::shared_ptr<Nodo> otro;
    explicit Nodo(char n) : nombre(n) {}
    ~Nodo() { std::cout << "muere " << nombre << std::endl; }
};
// endregion

int main() {
    // region: usar
    {
        auto a = std::make_shared<Nodo>('a');
        auto b = std::make_shared<Nodo>('b');
        a->otro = b;
        b->otro = a;
    }
    std::cout << "fuera del bloque" << std::endl;
    // endregion
}
