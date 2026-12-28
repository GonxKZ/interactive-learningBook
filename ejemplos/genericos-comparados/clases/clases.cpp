#include <print>
#include <string>
#include <typeinfo>
#include <vector>

template <typename T>
struct Pila { std::vector<T> datos; };

int main() {
    Pila<int> notas;
    Pila<std::string> nombres;
    std::println("{}", typeid(notas) == typeid(nombres));
}
