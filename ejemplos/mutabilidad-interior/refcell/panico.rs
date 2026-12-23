use std::cell::RefCell;

struct Agenda {
    tareas: RefCell<Vec<String>>,
}

impl Agenda {
    fn anadir(&self, tarea: &str) {
        self.tareas.borrow_mut().push(tarea.to_string());
    }

    fn repasar(&self) {
        for tarea in self.tareas.borrow().iter() {
            println!("{tarea}");
            if tarea.starts_with("comprar") {
                self.anadir("guardar la compra");
            }
        }
    }
}

fn main() {
    let agenda = Agenda { tareas: RefCell::new(vec![]) };
    agenda.anadir("llamar a Ada");
    agenda.anadir("comprar pan");
    agenda.repasar();
}
