#include <cstdio>
#include <memory>

// region: bien
struct Boton : std::enable_shared_from_this<Boton> {
    std::shared_ptr<Boton> yo() { return shared_from_this(); }
};
// endregion

int main() {
    // region: usar
    auto b = std::make_shared<Boton>();
    std::shared_ptr<Boton> c = b->yo();
    std::printf("b cree que hay %ld y c cree que hay %ld\n", b.use_count(), c.use_count());

    Boton suelto;
    try {
        suelto.yo();
    } catch (const std::bad_weak_ptr& e) {
        std::printf("en uno que no tiene dueño: %s\n", e.what());
    }
    // endregion
}
