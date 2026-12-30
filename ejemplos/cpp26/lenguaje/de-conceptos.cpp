// un concepto como parámetro|P2841R7|§13.2|__cpp_template_parameters
template <class T>
concept Corto = sizeof(T) <= 4;

template <template <class> concept C>
int pasa() { return C<int> ? 0 : 1; }

int main() { return pasa<Corto>(); }
