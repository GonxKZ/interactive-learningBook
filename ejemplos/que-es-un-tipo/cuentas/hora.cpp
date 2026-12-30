#include <chrono>
#include <print>

void fecha(int hora) {
    std::println("{} es {:%d/%m/%Y %T}", hora, std::chrono::sys_seconds{std::chrono::seconds{hora}});
}

int main() {
    fecha(0);
    fecha(2147483647);
    fecha(-2147483648);
}
