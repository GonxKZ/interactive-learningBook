#include <cstdio>
#include <memory>
#include <string>
#include <utility>
#include <vector>

// region: nodo
struct Carpeta : std::enable_shared_from_this<Carpeta> {
    std::string nombre;
    std::vector<std::shared_ptr<Carpeta>> dentro;
    std::weak_ptr<Carpeta> encima;

    explicit Carpeta(std::string n) : nombre(std::move(n)) {}
    ~Carpeta() { std::printf("muere %s\n", nombre.c_str()); }

    std::shared_ptr<Carpeta> crear(std::string n) {
        auto hija = std::make_shared<Carpeta>(std::move(n));
        hija->encima = weak_from_this();
        dentro.push_back(hija);
        return hija;
    }
    std::string ruta() const {
        auto madre = encima.lock();
        return madre ? madre->ruta() + "/" + nombre : nombre;
    }
};
// endregion

int main() {
    // region: usar
    auto raiz = std::make_shared<Carpeta>("juego");
    auto fotos = raiz->crear("texturas")->crear("suelo");
    std::printf("%s\n", fotos->ruta().c_str());
    raiz.reset();
    std::printf("%s\n", fotos->ruta().c_str());
    // endregion
}
