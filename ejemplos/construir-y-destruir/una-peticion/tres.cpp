#include <cstdio>
#include <cstdlib>
#include <new>

int peticiones = 0;

void* operator new(std::size_t bytes) {
    ++peticiones;
    if (void* sitio = std::malloc(bytes)) return sitio;
    throw std::bad_alloc{};
}

void operator delete(void* sitio) noexcept { std::free(sitio); }
void operator delete(void* sitio, std::size_t) noexcept { std::free(sitio); }

class Particula {
public:
    explicit Particula(int x) : x_{x} { std::printf("nace con x = %d\n", x_); }
    ~Particula() { std::printf("muere con x = %d\n", x_); }

private:
    int x_;
};

int main() {
    void* sitio = operator new(sizeof(Particula));
    for (int x = 1; x <= 3; ++x) {
        Particula* p = new (sitio) Particula{x};
        p->~Particula();
    }
    operator delete(sitio);
    std::printf("peticiones de memoria: %d\n", peticiones);
}
