# Ellevio / Vattenfall Eldistribution (effektavgift)

Estima la **tarifa de red sueca por potencia** (_effektavgift_) del mes en curso. La tarifa es un precio por kW multiplicado por la media de sus picos horarios más altos del mes, uno por día. Algunos operadores, como Ellevio, cuentan las horas nocturnas (22:00-06:00) a la mitad.

## Funcionamiento

Ninguna API pública da acceso a las cifras del gestor de red: la integración calcula la estimación ella misma, en local, a partir de la potencia de su hogar. Aliméntela con la acción de escena **Registrar la potencia del hogar** (por ejemplo cada minuto, desde la potencia de su contador): promedia las lecturas por hora local (hora de Estocolmo), conserva el pico más alto de cada día y promedia los más altos.

## Configuración

- **Tarifa**: SEK por kW y mes, según su factura de red (el valor por defecto es solo un ejemplo).
- **Número de picos promediados**: 3 en Ellevio.
- **Ponderación nocturna**, **inicio / fin de la noche**: Ellevio cuenta 22:00-06:00 a 0,5; use 1 para no ponderar.
- **Umbral de alerta**: potencia horaria ponderada que dispara la alerta.

La integración crea un dispositivo, **Effektavgift**, con la potencia media horaria, la media de picos del mes y la tarifa estimada (SEK). Las cifras son estimaciones: su factura es la referencia.

## Escenas y paneles

- Acciones: **Registrar la potencia del hogar** (salidas: media horaria, media de picos, tarifa) y **Obtener la estimación de la tarifa**.
- Disparadores: **Umbral de potencia superado** (una vez por hora) y **Pico del mes en aumento**.
- Widget **Tarifa por potencia**: media de picos, tarifa estimada, picos diarios más altos y botón de actualizar.
