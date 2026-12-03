# Guía de arte: realismo, no «de juguete»

Dirección decidida en la revisión de texturas (diciembre de 2026) a partir de los iconos de láser. Se aplica a
**todas** las correcciones de texturas: iconos de equipo, enemigos, obstáculos, botín, fondos y naves.

## Principio
Que cada objeto parezca **hardware real de una nave**, fabricado, usado y montado, no un juguete ni un
dibujo. Se puede inspirar en el acabado de los MMO de naves (renders 3D de estudio), pero los diseños,
nombres y logotipos son siempre propios: nunca copiar piezas, marcas ni iconos de otros juegos.

## Qué evitar (lo que hace que se vea de juguete)
- Formas cortas y redondeadas tipo cámara, pistola o secador; **empuñaduras** o gatillos de arma de mano.
- Plástico negro brillante uniforme, acabado de pintura digital o de dibujo animado.
- Una lente gigante que brilla de frente como único rasgo.
- Efectos dibujados fuera del objeto (rayos, cuchillas, chispas) para explicar lo que hace.
- Saturación alta en todo el objeto; colores de caramelo.
- Cada icono con un ángulo, una luz y una escala distintos.

## Qué buscar
- **Forma**: proporciones de pieza industrial montada en nave. En armas: cuerpo de culata macizo, cañones o
  raíles **largos** hacia delante, disipadores, carcasas apiladas, soportes y anclajes de montaje.
- **Materiales PBR reales**: paneles de metal pintado con desgaste en bordes, metal cepillado y pavonado,
  partes mate y semimate, goma, cristal; tornillería, rejillas de ventilación, cables y tuberías, juntas.
- **Detalle de fabricación**: franjas de peligro (amarillo/negro), etiquetas y placas pequeñas, numeración,
  símbolos de advertencia genéricos, marcas de soldadura. Texto legible no: solo marcas sugeridas.
- **Energía contenida**: el brillo solo en piezas de energía (bobinas, celdas, puntas de cañón, ranuras),
  pequeño, con un único color de acento por objeto.
- **Paleta**: base desaturada (blanco roto, gris, metal oscuro, azul marino, verde militar) más un acento.
  La rareza o el tipo se distingue por el acento y por la complejidad de la pieza, no saturando todo.

## Presentación de iconos (estándar)
- Vista de **tres cuartos**, el objeto apuntando hacia la **derecha y algo hacia abajo**, cámara un poco
  elevada, como un render de catálogo.
- Luz de estudio: principal suave arriba a la izquierda, relleno frío y contraluz que perfile el borde.
- **Fondo transparente**, objeto centrado ocupando ~85% del lienzo, sin sombras proyectadas cortadas.
- Original a 1024×1024 en `assets/source/...`, versión de juego a 512×512 (escritorio).
- Misma escala visual entre objetos de la misma familia; los de mayor rareza, algo más grandes y complejos.

## Progresión por rareza (equipo)
| Rareza | Aspecto |
|---|---|
| Común | Pieza de serie: pocos módulos, pintura gris/blanca gastada, un solo cañón. |
| Poco común / raro | Más módulos y cables, acento de color, mejor acabado. |
| Épico | Cuerpo más grande, varios cañones o raíles, celdas de energía visibles. |
| Reliquia | Fabricación especial: paneles de aleación, detalles dorados o de cobre envejecido. |
| Exótico | Tecnología extraña pero sólida: núcleos de energía encapsulados, geometría precisa, sin «magia». |
