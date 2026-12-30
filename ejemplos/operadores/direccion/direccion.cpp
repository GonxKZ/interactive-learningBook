#include <iostream>
#include <memory>

// region: tipo
struct Rara {
    int n = 7;
    std::nullptr_t operator&() const { return nullptr; }
};
// endregion

int main() {
    // region: usar
    const Rara r;
    std::cout << std::boolalpha << (&r == nullptr) << ' '
              << (std::addressof(r) == nullptr) << ' ' << std::addressof(r)->n << '\n';
    // endregion
}
