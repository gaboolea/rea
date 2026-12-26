-- Catálogo inicial: datos reales de configuración, no usuarios ni tareas ficticias.
insert into public.regions (id, name) values
 (15,'Arica y Parinacota'),(1,'Tarapacá'),(2,'Antofagasta'),(3,'Atacama'),(4,'Coquimbo'),(5,'Valparaíso'),(13,'Metropolitana de Santiago'),
 (6,'O''Higgins'),(7,'Maule'),(16,'Ñuble'),(8,'Biobío'),(9,'La Araucanía'),(14,'Los Ríos'),(10,'Los Lagos'),(11,'Aysén'),(12,'Magallanes');

-- Lanzamiento en Villarrica. El resto se activa desde el panel administrador.
insert into public.cities (region_id, name, slug, lat, lng, is_active) values
 (9,'Villarrica','villarrica',-39.2857,-72.2279,true),
 (9,'Pucón','pucon',-39.2822,-71.9545,false),(9,'Loncoche','loncoche',-39.3669,-72.6310,false),(9,'Temuco','temuco',-38.7359,-72.5904,false),
 (9,'Pitrufquén','pitrufquen',-38.9850,-72.6430,false),(9,'Freire','freire',-38.9530,-72.6220,false),(9,'Curarrehue','curarrehue',-39.3590,-71.5880,false),
 (9,'Gorbea','gorbea',-39.1000,-72.6830,false),(9,'Padre Las Casas','padre-las-casas',-38.7660,-72.5930,false),(9,'Angol','angol',-37.7950,-72.7160,false),
 (14,'Valdivia','valdivia',-39.8142,-73.2459,false),(14,'Panguipulli','panguipulli',-39.6430,-72.3320,false),(14,'Lanco','lanco',-39.4520,-72.7750,false),
 (15,'Arica','arica',-18.4783,-70.3126,false),(1,'Iquique','iquique',-20.2141,-70.1524,false),(2,'Antofagasta','antofagasta',-23.6509,-70.3975,false),
 (3,'Copiapó','copiapo',-27.3668,-70.3323,false),(4,'La Serena','la-serena',-29.9027,-71.2519,false),(5,'Valparaíso','valparaiso',-33.0472,-71.6127,false),
 (5,'Viña del Mar','vina-del-mar',-33.0245,-71.5518,false),(13,'Santiago','santiago',-33.4489,-70.6693,false),(6,'Rancagua','rancagua',-34.1708,-70.7444,false),
 (7,'Talca','talca',-35.4264,-71.6554,false),(16,'Chillán','chillan',-36.6066,-72.1034,false),(8,'Concepción','concepcion',-36.8270,-73.0503,false),
 (10,'Osorno','osorno',-40.5739,-73.1335,false),(10,'Puerto Varas','puerto-varas',-41.3195,-72.9854,false),(10,'Puerto Montt','puerto-montt',-41.4693,-72.9424,false),
 (11,'Coyhaique','coyhaique',-45.5712,-72.0685,false),(12,'Punta Arenas','punta-arenas',-53.1638,-70.9171,false);

insert into public.categories (slug, name, description, icon, sort) values
 ('hogar-y-limpieza','Hogar y limpieza','Aseo, orden y ayuda en casa','sparkles',10),
 ('compras-y-encargos','Compras y encargos','Supermercado, paquetes y retiros','shopping-basket',20),
 ('mascotas','Mascotas','Paseos, cuidado y compañía','paw-print',30),
 ('transporte-y-mudanzas','Transporte y mudanzas','Fletes, cajas y traslados','truck',40),
 ('reparaciones','Reparaciones','Muebles, cortinas y arreglos menores','hammer',50),
 ('jardineria','Jardinería','Pasto, patio, poda y leña','sprout',60),
 ('tecnologia','Tecnología','Computadores, celulares e internet','laptop',70),
 ('ayuda-personal','Ayuda personal','Filas, compañía y cuidado de casa','hand-helping',80),
 ('eventos','Eventos','Montaje, garzones y apoyo','party-popper',90),
 ('clases-y-tutorias','Clases y tutorías','Reforzamiento, idiomas y música','graduation-cap',100),
 ('tramites-y-gestiones','Trámites y gestiones','Documentos y diligencias','file-check',110),
 ('otros-servicios','Otros servicios','Todo lo demás','shapes',120);

insert into public.premium_plans (name, price, duration_days) values ('Premium mensual', 6990, 30), ('Premium trimestral', 17990, 90);

-- Términos normalizados: minúsculas, sin tildes y con n en lugar de ñ.
insert into private.moderation_terms (term, action, reason)
select btrim(t), a, r from (values
 ('block','las drogas están prohibidas en la plataforma.','marihuana,cocaina,pasta base,ketamina,tusi,extasis'),
 ('block','no se permiten armas ni municiones.','pistola,revolver,escopeta,municion,municiones,arma de fuego,armas de fuego'),
 ('block','no se permiten servicios sexuales.','sexo,sexual,sexuales,escort,contenido adulto'),
 ('block','no se permiten documentos falsos.','licencia medica falsa,certificado falso,titulo falso,documento falso,documentos falsos'),
 ('block','describe una actividad ilegal.','hackear,clonar tarjeta,clonar tarjetas,robar'),
 ('review','Los trabajos con gas requieren un instalador autorizado por la SEC.','gas,calefont,caldera'),
 ('review','Las instalaciones eléctricas requieren un instalador autorizado por la SEC.','electrico,electrica,electricos,electricas,electricidad,electricista,enchufe,enchufes,tablero'),
 ('review','El trabajo en altura exige equipo y capacitación.','techo,techumbre,en altura,andamio'),
 ('review','La tarea puede ser peligrosa y necesita revisión.','motosierra,asbesto,pesticida,pesticidas,quemar,quema'),
 ('review','Las tareas de salud requieren personal autorizado.','inyeccion,inyecciones,medicamento,medicamentos,enfermero,enfermera'),
 ('review','El cuidado de menores se revisa antes de publicarse.','nino,ninos,nina,ninas,bebe,guagua,ninera'),
 ('review','Las tareas con manejo de dinero se revisan para prevenir estafas.','transferencia,deposito bancario,cuenta rut,criptomoneda,criptomonedas')
) v(a, r, terms), unnest(string_to_array(terms, ',')) t;
