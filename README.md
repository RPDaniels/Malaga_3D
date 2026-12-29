# Málaga soñada en 3D

> *Una gaviota soñaba que era un humano... soñando que era una gaviota. Y en su sueño se adentró en Málaga buscando biznagas mágicas...*

![La bahía, el Parque y la Alcazaba vistos desde el vuelo de la gaviota](imagenes/panoramica.jpg)

### [▶ Jugar ahora](https://rpdaniels.github.io/Malaga_3D/)

**¿Tu ordenador va justo?** [▶ Jugar a la versión ligera](https://rpdaniels.github.io/Malaga_3D/ligera/): la misma ciudad y las mismas biznagas, con mucho menos trabajo para la tarjeta gráfica.

Un paseo por el centro de Málaga en el navegador, a pie o volando como una gaviota. Tu misión es encontrar las **24 biznagas** escondidas por la ciudad. De camino puedes descubrir **27 lugares**, de la Catedral al Pompidou. No hay tiempo ni enemigos.

| | |
|---|---|
| ![Plaza de la Constitución al anochecer](imagenes/plaza-constitucion.jpg) | ![Calle Alcazabilla, con la Alcazaba iluminada](imagenes/alcazaba.jpg) |
| Plaza de la Constitución | Calle Alcazabilla y la Alcazaba |

![Calle Beatas, con sus restaurantes y terrazas](imagenes/calle-beatas.jpg)

*Calle Beatas a las nueve de la noche*

## Qué encontrarás

- El centro, el puerto, la Malagueta y Gibralfaro sobre el plano real de la ciudad.
- Monumentos modelados a mano y fachadas inspiradas en las reales.
- Comercios, bares y terrazas, gente paseando, tráfico y semáforos.
- Cualquier hora del día, del amanecer a la noche.
- Una alegría original para guitarra española como música de fondo.
- Versión completa para ordenador, [versión ligera](https://rpdaniels.github.io/Malaga_3D/ligera/) para ordenadores modestos y gráficos ligeros en el móvil.

## Cómo se juega

| Acción | Teclado y ratón |
|---|---|
| Andar y girar | `W` `A` `S` `D` o las flechas |
| Correr | `Mayús` + andar |
| Saltar o ganar altura | `Espacio` |
| Mirar alrededor | Ratón |
| Levantar el vuelo o posarse | `F` |
| Volar más rápido o más lento | `W` / `S` |
| Mapa, con buscador de calles | `M` |
| Pista de la biznaga más cercana | `B` |
| Cambiar la hora | `T` |
| Cambiar de personaje | `C` |
| Sonido | `N` |
| Ayuda | `H` |

En el móvil se juega con los dedos: un círculo para andar y botones para volar y saltar.

## Ejecutarlo en tu ordenador

El juego es la carpeta `site`: una página estática, sin compilación. Necesita un servidor local, porque los módulos de JavaScript no se cargan abriendo el archivo directamente:

```
cd site
python3 -m http.server 8000
```

Después, abre <http://localhost:8000>, o <http://localhost:8000/?ligera> para la versión ligera.

## Qué hay en el repositorio

- `site/`: el juego, unos 33 MB. `js/` es el código, `data/` la ciudad, las texturas y la música, y `lib/` es Three.js.
- `ligera/`: la dirección para compartir la versión ligera. Es el mismo juego de `site/`, abierto con `?ligera`; lo que cambia está en `site/js/ligera.js`.
- `tools/`: los programas que generan los datos, los interiores, las personas y la música. No hacen falta para jugar. Algunos descargan datos o necesitan paquetes adicionales.

## Licencia

© 2026 RPDaniels. Cada parte tiene su licencia:

| Parte | Licencia |
|---|---|
| Código: `site/index.html`, `site/js` y los programas de `tools` | [GNU AGPL 3.0](LICENSE). Quien lo modifique y lo distribuya, o lo ofrezca en la web, debe publicar su código con la misma licencia |
| Contenidos propios: textos, música, ilustraciones, interiores y capturas | [CC BY-NC-SA 4.0](LICENSE-CONTENIDOS). Con atribución, sin uso comercial y compartiendo igual |
| Datos derivados de OpenStreetMap y Overture Maps, en `site/data` | [ODbL](https://opendatacommons.org/licenses/odbl/1-0/) y las licencias de sus fuentes. No les afecta la restricción comercial |
| Materiales de terceros (Three.js, MakeHuman, notas de guitarra) | La suya, indicada en los créditos |

Para un uso comercial de los contenidos, pide permiso abriendo una [incidencia](https://github.com/RPDaniels/Malaga_3D/issues).

## Créditos

- **Mapa:** © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), [Overture Maps Foundation](https://overturemaps.org). Los datos de calles y edificios están bajo la licencia ODbL, y los de comercios, bajo las [licencias de sus proveedores](https://docs.overturemaps.org/attribution/).
- **Relieve:** Terrain Tiles y, en los cerros, modelo digital del terreno [MDT05 CC-BY 4.0 scne.es](https://www.scne.es), adaptado.
- **Personas:** MakeHuman (CC0).
- **Guitarra:** [Meta Nylon Guitar](https://github.com/facebookincubator/meta-open-sound) (CC0).
- **Motor 3D:** [Three.js](https://threejs.org) (MIT).

Es una interpretación artística, no una reproducción exacta. Los nombres y marcas de comercios y monumentos pertenecen a sus titulares, que no están vinculados al proyecto.

*Dedicado a Ana*
