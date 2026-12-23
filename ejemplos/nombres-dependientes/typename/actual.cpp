#include <print>
#include <vector>

template <typename T>
class Pila {
public:
    using Datos = std::vector<T>;
    void meter(T const& x) { datos_.push_back(x); }
    bool tiene(T const& x) const {
        Pila::Datos const& datos = datos_;
        for (T const& y : datos)
            if (x == y) return true;
        return false;
    }

private:
    Datos datos_;
};

int main() {
    Pila<int> pila;
    pila.meter(7);
    std::println("{} {}", pila.tiene(7), pila.tiene(9));
}
