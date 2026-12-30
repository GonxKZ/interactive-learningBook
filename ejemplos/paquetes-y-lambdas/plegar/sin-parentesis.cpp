int suma(auto... n) { return n + ...; }

int main() { return suma(1, 2, 3); }
