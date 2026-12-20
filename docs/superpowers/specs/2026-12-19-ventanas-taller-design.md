# Ventanas de taller con identidad propia — diseño

**Fecha:** 2026-12-19 · **Módulo:** Armería y Botica Ampliadas (`armas-ampliadas`) · **Estado:** maquetas aprobadas por el usuario («me gusta, se siente mejor, más único») · aprobado por el usuario («todo eso, que quede muy bien… que se sienta único»).

## Intención

Las ventanas de trabajo del módulo deben sentirse **hechas a mano, profesionales y únicas**, no ventanas de Foundry montadas a base de cajas. Hoy son casi todas el aspecto de serie de Foundry (fieldsets con leyenda, botones por defecto, listas simples, 560–600 px fijos) y el Herbolario va por libre con otra paleta y su título sin traducir. El objetivo es una sola familia visual reconocible en todas.

## Alcance

Ventanas: **Forja** (incluida la **Tienda**, que es una pestaña suya, y el modo mercader), **Generador de botín**, **Banco del armero** (con el **mantenimiento de armas**), **Creador de mercaderes**, **Actualizador de objetos** y **Herbolario y Botica**.

**Ampliado el 2026-12-19** a petición del usuario («las ventanas donde dicen la descripción de las armas se puede mejorar»): la ventana **Mejoras y detalles** del arma y la de **Manos** (ambas se abren desde el HUD).

Fuera de alcance: la barra del HUD y la de BG3, las tarjetas de chat y las fichas de los objetos (descripciones).

## Objetivos

- Una estructura común: **placa de cabecera** (retrato del personaje, nombre del taller, monedero), **pestañas laterales** con icono y texto, **contenido** con buscador y filas de objeto, y **barra inferior fija** con la acción principal (pagar, forjar, reparar, generar, usar).
- Filas de objeto con icono grande, nombre, rareza en color, datos clave y precio alineado a la derecha; detalles desplegables.
- Ventanas más anchas por defecto y redimensionables; el contenido se adapta.
- Funciona en los temas **oscuro y claro** de Foundry 14, junto a dnd5e, Midi-QOL, Tidy y BG3 HUD sin chocar.
- Todo traducido (es/en); el título del Herbolario deja de estar escrito a mano.
- El Herbolario conserva un acento verde propio como seña, con la misma estructura que el resto.

## No objetivos / anti-objetivos

- **No** cambiar reglas, precios, datos ni lo que hace cada botón: es un cambio de presentación. La lógica de las apps (acciones `data-action`, estado) se conserva.
- **No** romper nada que otros módulos o pruebas usen (ids de ventana, clases `armas-ampliadas`, `aa-forge-app`, `exp-hamund-app`, acciones).
- **No** caer en el aspecto genérico de «tarjetas SaaS» (todo en tarjetas redondeadas iguales con la misma sombra) ni en etiquetas en mayúsculas sobre cada bloque.
- **No** depender de fuentes o imágenes externas: solo lo que ya trae Foundry/dnd5e o lo que el módulo empaquete.

## Enfoques considerados

1. **Retocar el CSS existente** sin tocar el HTML: barato, pero no permite pestañas laterales, placa ni barra fija; el resultado seguiría pareciendo Foundry de serie.
2. **Marco común compartido (elegido):** una hoja de estilos nueva con tokens propios y unas pocas funciones de maquetación compartidas (placa, pestañas, barra, fila de objeto) que cada ventana usa en su `_renderHTML`, conservando su lógica y sus acciones. Coste medio; consistencia total.
3. **Reescribir las ventanas con plantillas Handlebars:** más limpio a largo plazo, pero mucho más riesgo de romper comportamiento para el mismo resultado visual.

## Decisiones tomadas

- Enfoque 2. Primero **maquetas** (Forja/Tienda y Herbolario, temas oscuro y claro) que el usuario aprueba; después la implementación ventana a ventana.
- Paleta sobre la base de Foundry 14 con acentos de **latón y cuero**; Herbolario con acento verde.
- Tipografía: la de Foundry/dnd5e (Signika para el cuerpo, Modesto Condensed con respaldo Roboto Slab para títulos, Roboto Condensed para cifras).
- Pruebas: cada ventana conserva sus acciones (`data-action`) y se comprueba con capturas reales en Chrome a partir del HTML que generan sus funciones de render.

## Lo que queda al constructor

Tokens exactos, tamaños, el detalle de cada fila por ventana y el orden de implementación, siempre dentro de lo anterior y con el visto bueno del usuario sobre las maquetas.
