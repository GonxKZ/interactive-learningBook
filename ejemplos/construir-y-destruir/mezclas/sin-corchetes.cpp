#include <print>
#include <string>

int main() {
    std::string* nombres = new std::string[3];
    nombres[0] = "Ada";
    std::println("{}", nombres[0]);
    delete nombres;
}
