#include <cstdio>
#include <memory>
#include <vector>

struct Cancion;
struct Disco {
    std::vector<std::shared_ptr<Cancion>> canciones;
    ~Disco() { std::puts("se va el disco"); }
};
struct Cancion {
    std::shared_ptr<Disco> disco;
};

int main() {
    auto disco = std::make_shared<Disco>();
    disco->canciones.push_back(std::make_shared<Cancion>(disco));
    std::printf("al disco lo sujetan %ld\n", disco.use_count());
    std::fflush(stdout);  // antes de que hable el vigilante
}
