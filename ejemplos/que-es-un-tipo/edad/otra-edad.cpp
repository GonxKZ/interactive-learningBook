#include <print>

int main() {
    int edad = 25;
    {
        const char* edad = "veinticinco";
        std::println("dentro, {}", edad);
    }
    std::println("fuera, {}", edad);
}
