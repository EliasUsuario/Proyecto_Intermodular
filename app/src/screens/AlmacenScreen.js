// AlmacenScreen.js - estado del almacén (solo administrador)

// Alumno: Elías Martínez

// Dos pestañas: las máquinas (con filtro por estado) y los consumibles (con su stock).
// Al tocar una fila se abre su ficha, donde el administrador puede actuar.

import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listarArticulos, listarMaquinas } from '../api';
import Selector from '../Selector';
import { colores, coloresEstado, estilos } from '../tema';
import { etiquetaEstado, formatearFecha } from '../formato';

const ESTADOS = ['disponible', 'en_uso', 'en_mantenimiento', 'reservada'];

// nombres cortos para los filtros (las etiquetas de las fichas son más largas)
const NOMBRE_FILTRO = {
  disponible: 'Disponible',
  en_uso: 'En uso',
  en_mantenimiento: 'En mantenimiento',
  reservada: 'Reservada',
};

export default function AlmacenScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [pestana, setPestana] = useState('maquinas'); // 'maquinas' o 'consumibles'
  const [filtro, setFiltro] = useState('todas'); // 'todas' o un estado de máquina
  const [maquinas, setMaquinas] = useState([]);
  const [consumibles, setConsumibles] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // pido las dos listas a la vez
  async function cargar() {
    setCargando(true);
    setError('');
    try {
      const [listaMaquinas, listaConsumibles] = await Promise.all([
        listarMaquinas(),
        listarArticulos(undefined, 'consumible'),
      ]);
      setMaquinas(listaMaquinas);
      setConsumibles(listaConsumibles);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  // se recarga cada vez que se vuelve a ver la pantalla (por ejemplo al volver de una ficha)
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [])
  );

  // cuántas máquinas hay en cada estado, para enseñarlo en los filtros
  const cuantas = (estado) => maquinas.filter((maquina) => maquina.estado === estado).length;
  const opcionesFiltro = [
    { valor: 'todas', texto: 'Todas (' + maquinas.length + ')' },
    ...ESTADOS.map((estado) => ({ valor: estado, texto: NOMBRE_FILTRO[estado] + ' (' + cuantas(estado) + ')' })),
  ];

  const maquinasVisibles = filtro === 'todas' ? maquinas : maquinas.filter((maquina) => maquina.estado === filtro);
  const datos = pestana === 'maquinas' ? maquinasVisibles : consumibles;

  return (
    <View style={estilos.pantalla}>
      {/* arriba: pestañas y filtros */}
      <View style={{ paddingTop: 14, gap: 10 }}>
        <Selector
          opciones={[
            { valor: 'maquinas', texto: 'Máquinas' },
            { valor: 'consumibles', texto: 'Consumibles' },
          ]}
          valor={pestana}
          onCambio={setPestana}
        />
        {pestana === 'maquinas' && <Selector opciones={opcionesFiltro} valor={filtro} onCambio={setFiltro} />}
      </View>

      <FlatList
        data={datos}
        keyExtractor={(fila) => String(pestana === 'maquinas' ? fila.id_maquina : fila.id_articulo)}
        refreshing={cargando}
        onRefresh={cargar} // tirar hacia abajo para actualizar
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 20 }}
        ListHeaderComponent={
          error !== '' ? (
            <View style={[estilos.cajaError, { marginBottom: 14 }]}>
              <Text style={estilos.textoError}>{error}</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          cargando || error !== '' ? null : (
            <Text style={estilos.textoSecundario}>
              {pestana === 'maquinas' ? 'No hay máquinas en este estado.' : 'No hay consumibles.'}
            </Text>
          )
        }
        renderItem={({ item }) =>
          pestana === 'maquinas' ? (
            <FilaMaquina maquina={item} onPress={() => navigation.navigate('Maquina', { datos: item, textoVolver: 'Volver al almacén' })} />
          ) : (
            <FilaConsumible consumible={item} onPress={() => navigation.navigate('Consumible', { datos: item, textoVolver: 'Volver al almacén' })} />
          )
        }
      />
    </View>
  );
}

// fila de una máquina: nombre, estado y quién la tiene
function FilaMaquina({ maquina, onPress }) {
  const desde = formatearFecha(maquina.fecha_salida);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={'Abrir ' + maquina.nombre + ' ' + maquina.codigo_qr}
      style={({ pressed }) => [propios.fila, pressed && { opacity: 0.85 }]}
    >
      <View style={propios.cabecera}>
        <Text style={propios.nombre}>{maquina.nombre}</Text>
        <View style={[propios.etiqueta, { backgroundColor: coloresEstado[maquina.estado] || colores.gris }]}>
          <Text style={propios.textoEtiqueta}>{etiquetaEstado(maquina.estado)}</Text>
        </View>
      </View>
      <Text style={estilos.textoSecundario}>
        {maquina.codigo_qr}
        {maquina.numero_serie ? ' · nº de serie ' + maquina.numero_serie : ''}
      </Text>
      {maquina.estado === 'en_uso' && maquina.titular ? (
        <Text style={[estilos.texto, { marginTop: 6 }]}>
          La tiene {maquina.titular}
          {desde !== '' ? ' desde el ' + desde : ''}
        </Text>
      ) : null}
      {maquina.activo === false ? <Text style={propios.bloqueado}>Material bloqueado</Text> : null}
    </Pressable>
  );
}

// fila de un consumible: nombre y cuánto se puede coger
function FilaConsumible({ consumible, onPress }) {
  const disponible = consumible.stock_actual - consumible.stock_reservado;
  const stockBajo = consumible.stock_actual < consumible.stock_minimo;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={'Abrir ' + consumible.nombre + ' ' + consumible.codigo_qr}
      style={({ pressed }) => [propios.fila, pressed && { opacity: 0.85 }]}
    >
      <View style={propios.cabecera}>
        <Text style={propios.nombre}>{consumible.nombre}</Text>
        {stockBajo && (
          <View style={[propios.etiqueta, { backgroundColor: colores.error }]}>
            <Text style={propios.textoEtiqueta}>Stock bajo</Text>
          </View>
        )}
      </View>
      <Text style={estilos.textoSecundario}>{consumible.codigo_qr}</Text>
      <Text style={[estilos.texto, { marginTop: 6 }]}>
        {disponible} {consumible.unidad_medida} disponibles (mínimo {consumible.stock_minimo})
      </Text>
      {consumible.activo === false ? <Text style={propios.bloqueado}>Material bloqueado</Text> : null}
    </Pressable>
  );
}

const propios = StyleSheet.create({
  fila: {
    backgroundColor: colores.blanco,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 16,
    marginBottom: 12,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  nombre: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: colores.tinta,
  },
  etiqueta: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  textoEtiqueta: {
    color: colores.blanco,
    fontSize: 14,
    fontWeight: '700',
  },
  bloqueado: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '700',
    color: colores.error,
  },
});
