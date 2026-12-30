#include <print>

char const* desde_uno();
char const* desde_dos();

int main() {
    std::println("uno.cpp  {}", desde_uno());
    std::println("dos.cpp  {}", desde_dos());
}
