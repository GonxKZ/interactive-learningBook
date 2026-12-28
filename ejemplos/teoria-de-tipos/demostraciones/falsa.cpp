#include <string>

// A implica B, para cualquier A y cualquier B. Es falso.
template <class A, class B>
B lo_que_sea(A) {
    throw "no tengo ningún B";
}

int main() {
    std::string s = lo_que_sea<int, std::string>(7);
}
