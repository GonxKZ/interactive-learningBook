#include <cstdio>
#include <cstdlib>
#include <new>
#include <string>

void* operator new[](std::size_t bytes) {
    std::printf("%zu bytes\n", bytes);
    if (void* sitio = std::malloc(bytes)) return sitio;
    throw std::bad_alloc{};
}

void operator delete[](void* sitio) noexcept { std::free(sitio); }

void operator delete[](void* sitio, std::size_t) noexcept { std::free(sitio); }

int main() {
    std::printf("un std::string mide %zu\n", sizeof(std::string));
    std::printf("new char[100]:       ");
    delete[] new char[100];
    std::printf("new std::string[2]:  ");
    delete[] new std::string[2];
    std::printf("new std::string[0]:  ");
    delete[] new std::string[0];
    std::printf("new std::string*[2]: ");
    delete[] new std::string*[2];
}
