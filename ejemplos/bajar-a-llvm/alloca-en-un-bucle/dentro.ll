; Cuenta hasta n con una variable que se crea en cada vuelta.
define i64 @cuenta(i64 %n) {
entrada:
  %va = alloca i64
  store i64 0, ptr %va
  br label %vuelta
vuelta:
  %i = load i64, ptr %va
  %x = alloca i64
  store i64 %i, ptr %x
  %1 = load i64, ptr %x
  %otra = add i64 %1, 1
  store i64 %otra, ptr %va
  %sigue = icmp slt i64 %otra, %n
  br i1 %sigue, label %vuelta, label %fin
fin:
  ret i64 %otra
}

@formato = private constant [6 x i8] c"%lld\0A\00"
declare i32 @printf(ptr, ...)

define i32 @main() {
  %cuantas = call i64 @cuenta(i64 1000000)
  %letras = call i32 (ptr, ...) @printf(ptr @formato, i64 %cuantas)
  ret i32 0
}
