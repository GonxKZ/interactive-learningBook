#include <iostream>
#include <memory>

// region: mirar
void mirar(std::auto_ptr<int> p) { std::cout << "hay un " << *p << '\n'; }

int main() {
    std::auto_ptr<int> a(new int(5));
    mirar(a);
    std::cout << (a.get() ? "a sigue teniéndolo" : "a ya no tiene nada") << '\n';
}
// endregion
