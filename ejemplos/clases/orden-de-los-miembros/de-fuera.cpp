#include <cstdlib>
#include <print>

class Tramo {
public:
    Tramo(int inicio, int largo)
        : inicio_{inicio}, fin_{inicio_ + largo} {}
    int fin() const { return fin_; }

private:
    int fin_;
    int inicio_;
};

int main(int argc, char** argv) {
    if (argc < 3) return 1;
    Tramo tramo{std::atoi(argv[1]), std::atoi(argv[2])};
    std::println("acaba en {}", tramo.fin());
}
