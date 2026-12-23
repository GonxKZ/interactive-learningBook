#include <cstddef>
#include <iterator>
#include <list>
#include <print>
#include <vector>

long distancia(const long* a, const long* b) {
    return reinterpret_cast<const std::byte*>(b) -
           reinterpret_cast<const std::byte*>(a);
}

int main() {
    const std::vector<long> v{10, 20, 30, 40};
    const std::list<long> l{10, 20, 30, 40};

    std::println("un long ocupa          {} bytes", sizeof(long));
    std::println("el objeto vector ocupa {}", sizeof v);
    std::println("el objeto list ocupa   {}", sizeof l);

    std::println("en el vector, de un número al siguiente hay {}",
                 distancia(&v[0], &v[1]));
    std::println("en la lista, de un número al siguiente hay  {}",
                 distancia(&l.front(), &*std::next(l.begin())));
}
