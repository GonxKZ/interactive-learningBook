#include <print>
#include <vector>

struct Pila {
    void meter(int n) { v.push_back(n); }
    std::vector<int> v;
};

template <typename Base>
struct ConRegistro : Base {
    void meter(int n) {
        std::print("meter({}) ", n);
        Base::meter(n);
    }
};
template <typename Base>
struct ConLimite : Base {
    void meter(int n) {
        if (this->v.size() < 2) Base::meter(n);
    }
};

void llenar(auto pila) {
    for (int n : {7, 8, 9}) pila.meter(n);
    std::println("quedan {}", pila.v);
}

int main() {
    llenar(ConLimite<ConRegistro<Pila>>{});
    llenar(ConRegistro<ConLimite<Pila>>{});
}
