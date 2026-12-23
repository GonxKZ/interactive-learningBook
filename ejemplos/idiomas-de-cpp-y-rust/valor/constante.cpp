#include <memory>
#include <print>

// region: hueco
class Emisor {
public:
    void mira() const { d->vivas = 0; }  // const, y lo cambia
    int vivas() const { return d->vivas; }

private:
    struct Dentro {
        int vivas = 7;
    };
    std::unique_ptr<Dentro> d = std::make_unique<Dentro>();
};
// endregion

int main() {
    const Emisor e;
    std::println("antes {}", e.vivas());
    e.mira();
    std::println("después {}", e.vivas());
}
