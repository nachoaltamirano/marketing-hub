//! Datos de ejemplo que se cargan si el usuario elige "Empezar con datos de ejemplo".

use rusqlite::Connection;

use crate::models::{NewProject, NewTask, NewTopic};
use crate::repositories::{project_repo, task_repo, topic_repo, DbResult};

const TOPICS: [&str; 9] = [
    "Digital",
    "Influencers / Atletas",
    "Retail / Tiendas",
    "Producto",
    "E-commerce",
    "Eventos",
    "Clientes",
    "Administración",
    "Pedidos",
];

fn topic_id(conn: &Connection, name: &str) -> DbResult<String> {
    match topic_repo::find_by_name(conn, name)? {
        Some(topic) => Ok(topic.id),
        None => Ok(topic_repo::create(conn, &NewTopic { name: name.into() })?.id),
    }
}

fn project(conn: &Connection, name: &str, description: Option<&str>) -> DbResult<String> {
    let input = NewProject {
        name: name.into(),
        description: description.map(Into::into),
        deadline: None,
    };
    Ok(project_repo::create(conn, &input)?.id)
}

fn task(
    conn: &Connection,
    title: &str,
    description_html: Option<&str>,
    project_id: Option<&str>,
    parent_task_id: Option<&str>,
    topic_ids: Vec<String>,
) -> DbResult<String> {
    let input = NewTask {
        title: title.into(),
        description_html: description_html.map(Into::into),
        project_id: project_id.map(Into::into),
        parent_task_id: parent_task_id.map(Into::into),
        topic_ids: Some(topic_ids),
    };
    Ok(task_repo::create(conn, &input)?.id)
}

pub fn load(conn: &Connection) -> DbResult<()> {
    for name in TOPICS {
        topic_id(conn, name)?;
    }
    let digital = topic_id(conn, "Digital")?;
    let influencers = topic_id(conn, "Influencers / Atletas")?;
    let retail = topic_id(conn, "Retail / Tiendas")?;
    let producto = topic_id(conn, "Producto")?;

    // Carrera Baires 15K
    let carrera = project(
        conn,
        "Carrera Baires 15K",
        Some("Carrera de 15K en Buenos Aires. Coordinar comunicación, influencers/atletas y presencia en locales."),
    )?;
    let comunicacion = task(
        conn,
        "Armar comunicación digital",
        Some(
            "<p>Preparar la comunicación de la carrera para redes. La pieza principal es la comunicación de largada.</p>\
             <p>Coordinar con diseño y después enviar la versión final a la agencia. Tener en cuenta que el formato \
             tiene que funcionar para feed y stories.</p>",
        ),
        Some(&carrera),
        None,
        vec![digital.clone()],
    )?;
    for subtask in [
        "Mandar brief a diseñadores",
        "Recibir propuesta",
        "Revisar propuesta",
        "Pedir modificaciones",
        "Aprobar pieza",
    ] {
        task(conn, subtask, None, Some(&carrera), Some(&comunicacion), vec![])?;
    }
    task(
        conn,
        "Mandar invitación a influencers y atletas",
        Some("<p>Seleccionar influencers y atletas, enviar invitaciones y coordinar el envío de producto.</p>"),
        Some(&carrera),
        None,
        vec![influencers.clone()],
    )?;
    task(
        conn,
        "Mandar corpóreos de la carrera a los locales",
        Some("<p>Confirmar cantidad de locales, preparar materiales y coordinar envíos.</p>"),
        Some(&carrera),
        None,
        vec![retail],
    )?;

    // Lanzamiento Guide 19
    let guide = project(
        conn,
        "Lanzamiento Guide 19",
        Some("Lanzamiento del Guide 19: campaña digital, influencers y landing de producto."),
    )?;
    task(conn, "Campaña digital Guide 19", None, Some(&guide), None, vec![digital.clone(), producto.clone()])?;
    task(conn, "Selección de influencers Guide 19", None, Some(&guide), None, vec![influencers])?;

    // Nueva Elite 3 (sin tareas propias)
    project(conn, "Nueva Elite 3", None)?;

    // Tareas sueltas (sin proyecto)
    task(conn, "Armar banner Nueva Elite 3", None, None, None, vec![digital])?;
    task(conn, "Revisar propuesta de agencia", None, None, None, vec![])?;
    task(conn, "Actualizar presentación de producto", None, None, None, vec![producto])?;
    Ok(())
}
