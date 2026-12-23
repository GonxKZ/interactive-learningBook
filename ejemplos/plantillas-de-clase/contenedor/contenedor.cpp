#include <deque>
#include <print>
#include <vector>

template <typename T, template <typename> class Contenedor>
class Pila {
public:
    void meter(T x) { datos_.push_back(x); }
    T sacar() {
        T ultimo = datos_.back();
        datos_.pop_back();
        return ultimo;
    }

private:
    Contenedor<T> datos_;
};

int main() {
    Pila<int, std::vector> una;
    Pila<int, std::deque> otra;
    una.meter(7);
    otra.meter(9);
    std::println("{} {}", una.sacar(), otra.sacar());
}
