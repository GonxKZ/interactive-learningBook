#include <map>
#include <string>

void guardar(std::map<std::string, int> const& edades);

int main() {
    guardar({{"Ana", 31}});
}
