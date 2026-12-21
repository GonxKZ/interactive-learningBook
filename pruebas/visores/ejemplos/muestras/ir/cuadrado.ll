; El cuadrado de un número, escrito a mano en la representación intermedia de LLVM.
@formato = private constant [17 x i8] c"%d al cuadrado: \00"
@linea = private constant [4 x i8] c"%d\0A\00"

declare i32 @printf(ptr, ...)

define i32 @cuadrado(i32 %x) {
entrada:
  %producto = mul nsw i32 %x, %x
  ret i32 %producto
}

define i32 @main() {
entrada:
  %resultado = call i32 @cuadrado(i32 12)
  call i32 (ptr, ...) @printf(ptr @formato, i32 12)
  call i32 (ptr, ...) @printf(ptr @linea, i32 %resultado)
  ret i32 0
}
