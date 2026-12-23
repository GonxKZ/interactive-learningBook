#include <print>

int main() {
    char letras[]{"hola"};
    char* pc = letras;
    const char* const* pcc = &pc;
    std::println("{}", *pcc);
}
