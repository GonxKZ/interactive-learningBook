#include <print>

template <typename T>
struct Base {
    void avisar() { std::println("{} bytes", sizeof(T)); }
};

template <>
struct Base<void> {};

template <typename T>
struct Hija : Base<T> {
    void saludar() { std::println("hola"); }
    void con_this() { this->avisar(); }
};

int main() {
    Hija<int>{}.con_this();
    Hija<void>{}.saludar();
#ifdef VACIA
    Hija<void>{}.con_this();
#endif
}
