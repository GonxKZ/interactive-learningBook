#include <cstdio>

class Aviso {
public:
    explicit Aviso(const char* nombre) : nombre_{nombre} { std::printf("nace %s\n", nombre_); }
    ~Aviso() { std::printf("muere %s\n", nombre_); }

    Aviso(const Aviso&) = delete;
    Aviso& operator=(const Aviso&) = delete;

private:
    const char* nombre_;
};
