; region: dos-salidas
define i64 @mayor(i64 %a, i64 %b) {
entrada:
  %gana.a = icmp sgt i64 %a, %b
  br i1 %gana.a, label %es.a, label %es.b
es.a:
  ret i64 %a
es.b:
  ret i64 %b
}
; endregion

; region: una-salida
define i64 @mayor_con_phi(i64 %a, i64 %b) {
entrada:
  %gana.a = icmp sgt i64 %a, %b
  br i1 %gana.a, label %es.a, label %fin
es.a:
  br label %fin
fin:
  %cual = phi i64 [ %b, %entrada ], [ %a, %es.a ]
  ret i64 %cual
}
; endregion

@formato = private constant [11 x i8] c"%lld %lld\0A\00"
declare i32 @printf(ptr, ...)

define i32 @main() {
  %1 = call i64 @mayor(i64 3, i64 8)
  %2 = call i64 @mayor_con_phi(i64 3, i64 8)
  call i32 (ptr, ...) @printf(ptr @formato, i64 %1, i64 %2)
  ret i32 0
}
