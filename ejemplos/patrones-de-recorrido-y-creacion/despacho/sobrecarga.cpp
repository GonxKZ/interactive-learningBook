#include <memory>
#include <print>

struct Nodo {
    virtual ~Nodo() = default;
};
struct Numero : Nodo {};

// region: sobrecarga
void di(const Nodo&) { std::println("es un nodo"); }
void di(const Numero&) { std::println("es un número"); }

int main() {
    const std::unique_ptr<Nodo> n = std::make_unique<Numero>();
    di(*n);
    di(Numero{});
}
// endregion
