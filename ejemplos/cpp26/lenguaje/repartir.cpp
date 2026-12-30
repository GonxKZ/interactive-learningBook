// un paquete en una ligadura|P1061R10|§9.7|__cpp_structured_bindings
struct Punto {
    int x, y, z;
};

template <class T>
int suma(T t) {
    auto [... partes] = t;
    return (partes + ...);
}

int main() { return suma(Punto{1, -1, 0}); }
