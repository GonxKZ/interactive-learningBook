; Un programa escrito a mano en la representación intermedia de LLVM.
; El triple y la disposición de datos dicen para qué máquina es: sin ellos, Clang avisa al compilarlo.
target datalayout = "e-m:e-p270:32:32-p271:32:32-p272:64:64-i64:64-i128:128-f80:128-n8:16:32:64-S128"
target triple = "x86_64-pc-linux-gnu"

; Una intrínseca: no es una función de ninguna biblioteca, sino una instrucción que el compilador
; traduce. En x86-64 se convierte en ud2, una instrucción hecha para no ser válida.
declare void @llvm.trap()

define i32 @main() {
entrada:
  call void @llvm.trap()
  unreachable
}
