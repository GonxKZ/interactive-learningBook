#include <print>
#include <string>

std::string siguiente() {
    static int van = 0;
    return ++van == 1 ? "Ada" : "Blas";
}

int main() {
    std::string primero = siguiente();
    std::string segundo = siguiente();
    std::println("Juegan {} y {}", primero, segundo);
}
