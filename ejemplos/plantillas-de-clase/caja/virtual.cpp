#include <string>

template <typename T>
struct Caja {
    T valor{};
    virtual T mitad() const { return valor / 2; }
};

Caja<std::string> texto;
