#include <iterator>
#include <print>
#include <string>
#include <vector>

template <typename T>
class Pila {
public:
    template <typename It>
    Pila(It desde, It hasta) : datos_(desde, hasta) {}
    T const& cima() const { return datos_.back(); }

private:
    std::vector<T> datos_;
};

#ifndef SIN_GUIA
template <typename It>
Pila(It, It) -> Pila<typename std::iterator_traits<It>::value_type>;
#endif

int main() {
    std::vector<std::string> nombres{"Ana", "Eva", "Zoe"};
    Pila pila(nombres.begin(), nombres.end());
    std::println("{}", pila.cima());
}
