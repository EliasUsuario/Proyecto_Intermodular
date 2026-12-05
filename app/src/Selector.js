// Selector.js - fila de opciones para filtrar o cambiar de pestaña (tipo "chips")

// Alumno: Elías Martínez
// opciones: (valor, texto). valor: la opción elegida .  onCambio(valor): se llama al pulsar otra

import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { colores } from './tema';

export default function Selector({ opciones, valor, onCambio }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 4 }}
      keyboardShouldPersistTaps="handled"
    >
      {opciones.map((opcion) => {
        const activa = opcion.valor === valor;
        return (
          <Pressable
            key={String(opcion.valor)}
            onPress={() => onCambio(opcion.valor)}
            accessibilityRole="button"
            accessibilityState={{ selected: activa }}
            accessibilityLabel={opcion.texto}
            style={[estilos.opcion, activa && estilos.activa]}
          >
            <Text style={[estilos.texto, activa && estilos.textoActivo]}>{opcion.texto}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  opcion: {
    minHeight: 44, // alto suficiente para pulsarlo bien
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colores.borde,
    backgroundColor: colores.blanco,
  },
  activa: {
    backgroundColor: colores.azul,
    borderColor: colores.azul,
  },
  texto: {
    fontSize: 16,
    fontWeight: '600',
    color: colores.tinta,
  },
  textoActivo: {
    color: colores.blanco,
  },
});
