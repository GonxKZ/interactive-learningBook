#include <print>

template <typename T>
struct Base {
    virtual ~Base() = default;
    virtual void avisar() { std::println("el de la base"); }
};

template <typename T>
struct Hija : Base<T> {
    void con_this() { this->avisar(); }
    void con_apellido() { Base<T>::avisar(); }
};

struct Nieta : Hija<int> {
    void avisar() override { std::println("el de la nieta"); }
};

int main() {
    Nieta nieta;
    nieta.con_this();
    nieta.con_apellido();
}
