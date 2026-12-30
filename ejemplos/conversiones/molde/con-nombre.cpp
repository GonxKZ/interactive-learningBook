struct Animal {};
struct Perro : Animal {};
enum Palo { oros, copas };

int const k = 7;
double d = 3.9;
int n = 5;
Animal* a = new Perro;
Perro const* pc = new Perro;

int uno = static_cast<int>(d);
Palo dos = static_cast<Palo>(1);
int* tres = const_cast<int*>(&k);
Perro* cuatro = static_cast<Perro*>(a);
long cinco = reinterpret_cast<long>(&n);
float* seis = reinterpret_cast<float*>(&n);
Animal* siete = const_cast<Animal*>(static_cast<Animal const*>(pc));
char* ocho = const_cast<char*>(reinterpret_cast<char const*>(&k));
unsigned char nueve = static_cast<unsigned char>(n);
void* diez = &n;
