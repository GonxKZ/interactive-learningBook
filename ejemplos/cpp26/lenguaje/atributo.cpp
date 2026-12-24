// un atributo en una ligadura|P0609R3|§9.1|__cpp_structured_bindings
struct Punto {
    int x, y;
};

int main() {
    auto [x, y [[maybe_unused]]] = Punto{0, 1};
    return x;
}
