# sh compila.sh compilador fuente ejecutable
# El compilador escribe C y gcc hace el resto, o el que diga la variable «remata».
# Los archivos de en medio se llaman siempre igual.
./"$1" < "$2" > salida.c && ${remata:-gcc} salida.c -o salida && mv salida "$3"
