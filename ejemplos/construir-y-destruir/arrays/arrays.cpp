#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <new>

void* ultimo = nullptr;

void* operator new[](std::size_t bytes) {
    std::printf("%2zu bytes pedidos", bytes);
    ultimo = std::malloc(bytes);
    if (ultimo == nullptr) throw std::bad_alloc{};
    return ultimo;
}

void operator delete[](void* sitio) noexcept { std::free(sitio); }

void operator delete[](void* sitio, std::size_t) noexcept { std::free(sitio); }

struct Punto {
    int x, y;
};

struct Ficha {
    int numero = 0;
    ~Ficha() { numero = -1; }
};

struct alignas(16) Vector {
    float xyzw[4];
    ~Vector() { xyzw[0] = 0; }
};

template <class T>
void probar(const char* nombre) {
    std::printf("new %s[3]: ", nombre);
    T* p = new T[3];
    long antes = reinterpret_cast<char*>(p) - static_cast<char*>(ultimo);
    std::printf(", el primero a %2ld del principio", antes);
    if (antes > 0) {
        std::size_t cuantos = 0;
        std::memcpy(&cuantos, reinterpret_cast<char*>(p) - sizeof cuantos, sizeof cuantos);
        std::printf(", y justo delante un %zu", cuantos);
    }
    std::puts("");
    delete[] p;
}

int main() {
    std::printf("Punto %zu, Ficha %zu, Vector %zu bytes\n", sizeof(Punto), sizeof(Ficha), sizeof(Vector));
    probar<Punto>("Punto");
    probar<Ficha>("Ficha");
    probar<Vector>("Vector");
}
