#include <cstdlib>
#include <new>
#include <print>

int main(int argc, char**) {
    std::size_t un_pebibyte = std::size_t{1} << (49 + argc);

    void* a = std::malloc(un_pebibyte);
    std::println("malloc:        {}", a == nullptr ? "puntero nulo" : "memoria");

    char* b = new (std::nothrow) char[un_pebibyte];
    std::println("new (nothrow): {}", b == nullptr ? "puntero nulo" : "memoria");

    try {
        char* c = new char[un_pebibyte];
        std::println("new:           memoria");
        delete[] c;
    } catch (const std::bad_alloc& e) {
        std::println("new:           lanza {}", e.what());
    }

    delete[] b;
    std::free(a);
}
