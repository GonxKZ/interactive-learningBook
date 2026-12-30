#include <print>
#include <string>

std::string siguiente() {
    static int van = 0;
    return ++van == 1 ? "Ada" : "Blas";
}

int main() {
    std::string turno = siguiente() + " y " + siguiente();
    std::println("Juegan {}", turno);
}
