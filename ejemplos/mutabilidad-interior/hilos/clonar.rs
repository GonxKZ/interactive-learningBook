use std::rc::Rc;
use std::sync::Arc;

#[unsafe(no_mangle)]
pub fn clonar_rc(a: &Rc<u32>) -> Rc<u32> {
    Rc::clone(a)
}

#[unsafe(no_mangle)]
pub fn clonar_arc(a: &Arc<u32>) -> Arc<u32> {
    Arc::clone(a)
}
