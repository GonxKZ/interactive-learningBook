#include <deque>
#include <print>

template <typename T, typename Contenedor = std::deque<T>>
class Pila {
public:
    void meter(T x) { datos_.push_back(x); }
    T sacar() {
        T ultimo = datos_.back();
        datos_.pop_back();
        return ultimo;
    }

private:
    Contenedor datos_;
};

int main() {
    Pila<int> pila;
    pila.meter(7);
    std::println("{}", pila.sacar());
}
