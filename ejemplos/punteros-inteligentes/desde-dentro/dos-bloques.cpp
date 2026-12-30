#include <iostream>
#include <memory>

// region: mal
struct Boton {
    std::shared_ptr<Boton> yo() { return std::shared_ptr<Boton>(this); }
};
// endregion

int main() {
    // region: usar
    auto a = std::make_unique<Boton>();
    std::shared_ptr<Boton> b(a.release());
    std::shared_ptr<Boton> c = b->yo();
    std::cout << "b cree que hay " << b.use_count() << " y c cree que hay " << c.use_count() << std::endl;
    // endregion
}
